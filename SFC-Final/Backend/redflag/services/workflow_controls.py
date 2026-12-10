"""
Controlled workflow actions for Red Flag RBAC:
- save_action_draft: Action Owner (or Coordinator) saves Stage 2 / 3 progress without bypassing Quality review.
- return_for_corrections: Quality Reviewer / Coordinator returns Stage 2/3 for corrections with mandatory remarks.
- reopen_red_flag: Coordinator-only authorized reopen with mandatory reason and audit trail.
- reassign_red_flag: Coordinator-only reassignment of Action Owner / target dept / QA reviewer with audit trail.
- add_comment: Role-checked comments, clarification requests & responses, Quality observations.
"""
import logging
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from ..models import (
    RedFlag, RedFlagComment, StageHistory, RedFlagAuditLog,
    Department, Employee
)
from ..enums import Status, QaCustodianStatus
from ..exceptions import UnprocessableEntity
from ..permissions import (
    user_roles,
    can_view_flag,
    is_assigned_action_owner,
    resolve_user_redflag_access,
    ROLE_INITIATOR,
    ROLE_TARGET_PERSON,
    ROLE_QUALITY_CUSTODIAN,
    ROLE_PLANT_HEAD,
    MODULE_ROLE_COORDINATOR,
    MODULE_ROLE_QUALITY_REVIEWER,
    MODULE_ROLE_ACTION_OWNER,
)

logger = logging.getLogger(__name__)


def _actor_label_and_emp(user):
    employee = getattr(user, 'employee_profile', None)
    if employee:
        return employee, employee.label
    full_name = user.get_full_name() if hasattr(user, 'get_full_name') else ''
    return None, (full_name or getattr(user, 'username', 'User'))


def save_action_draft(flag_id, user, draft_data, ip=None, user_agent=''):
    """
    Allows assigned Action Owner (or Coordinator) to save Stage 2/3 in-progress draft work
    without bypassing workflow submission or Quality review.
    """
    roles = user_roles(user)
    is_coordinator = ROLE_PLANT_HEAD in roles

    if not isinstance(draft_data, dict):
        raise UnprocessableEntity({'draft': 'Draft payload must be a JSON object.'})

    with transaction.atomic():
        try:
            flag = RedFlag.objects.select_for_update().get(id=flag_id, deleted_at__isnull=True)
        except RedFlag.DoesNotExist:
            raise UnprocessableEntity("Red Flag not found.")

        if flag.status == Status.CLOSED:
            raise UnprocessableEntity("Cannot save action drafts on a Closed Red Flag.")

        if not (is_coordinator or is_assigned_action_owner(user, flag)):
            raise PermissionDenied("Only the assigned Action Owner or Red Flag Coordinator can save action drafts.")

        if not is_coordinator and flag.status == Status.UNDER_SUSTENANCE:
            raise PermissionDenied("Action Owner cannot edit drafts once the record is under Quality 3M Sustenance.")

        merged = dict(flag.action_draft or {})
        for key in ('containment', 'rootCause', 'remarks', 'evidenceUrls'):
            if key in draft_data:
                merged[key] = draft_data[key]
        merged['updatedAt'] = timezone.now().isoformat()

        flag.action_draft = merged
        flag.row_version += 1
        flag.save(update_fields=['action_draft', 'row_version', 'updated_at'])

        RedFlagAuditLog.objects.create(
            red_flag=flag,
            actor=user,
            action='ACTION_DRAFT_SAVED',
            changes={'draft_keys': list(draft_data.keys())},
            ip=ip,
            user_agent=user_agent,
        )

    return flag


def return_for_corrections(flag_id, user, reason, target_stage='rootcause', ip=None, user_agent=''):
    """
    Quality Reviewer or Coordinator returns a submitted Stage 2 / Stage 3 record
    to the Action Owner for corrections with mandatory remarks.
    """
    roles = user_roles(user)
    is_coordinator = ROLE_PLANT_HEAD in roles
    is_qa_reviewer = ROLE_QUALITY_CUSTODIAN in roles

    if not (is_coordinator or is_qa_reviewer):
        raise PermissionDenied("Only Quality Reviewer or Red Flag Coordinator can return records for corrections.")

    reason_str = (reason or '').strip()
    if not reason_str:
        raise UnprocessableEntity({'reason': 'Feedback reason is required when returning a record for corrections.'})

    emp, actor_name = _actor_label_and_emp(user)

    with transaction.atomic():
        try:
            flag = RedFlag.objects.select_for_update().get(id=flag_id, deleted_at__isnull=True)
        except RedFlag.DoesNotExist:
            raise UnprocessableEntity("Red Flag not found.")

        if flag.status not in (Status.CONTAINED, Status.IN_PROGRESS):
            raise UnprocessableEntity(
                f"Record can only be returned for corrections from Contained or In-Progress status (current: {flag.status})."
            )

        old_status = flag.status
        stage_key = (target_stage or 'rootcause').lower().strip()
        if stage_key == 'containment':
            new_status = Status.OPEN
            current_att = flag.containment_attempts.filter(is_current=True).first()
            if current_att:
                from ..enums import ContainmentStatus
                current_att.status = ContainmentStatus.REJECTED
                current_att.rejection_reason = reason_str
                current_att.verified_by = emp or flag.qa_custodian
                current_att.verified_by_name = actor_name
                current_att.verified_at = timezone.now()
                current_att.save(update_fields=['status', 'rejection_reason', 'verified_by', 'verified_by_name', 'verified_at'])
        else:
            new_status = Status.IN_PROGRESS if flag.status == Status.IN_PROGRESS else Status.CONTAINED

        flag.status = new_status
        flag.qa_custodian_status = QaCustodianStatus.REVIEW_PENDING
        flag.qa_custodian_notes = reason_str
        flag.row_version += 1
        flag.save()

        RedFlagComment.objects.create(
            red_flag=flag,
            author=user,
            author_employee=emp,
            author_name=actor_name,
            author_role='Coordinator' if is_coordinator else 'Quality Reviewer',
            comment_type='RETURN_FEEDBACK',
            body=reason_str,
        )

        StageHistory.objects.create(
            red_flag=flag,
            stage='CAPA' if stage_key != 'containment' else 'Containment',
            event='ACTION_RETURNED',
            completed_at=timezone.now(),
            completed_by=emp,
            completed_by_name=actor_name,
            sign_off_role='Coordinator' if is_coordinator else 'Quality Reviewer',
            notes=f"Returned for corrections ({stage_key}): {reason_str}",
            from_status=old_status,
            to_status=new_status,
        )

        RedFlagAuditLog.objects.create(
            red_flag=flag,
            actor=user,
            action='ACTION_RETURNED',
            changes={
                'status': [old_status, new_status],
                'target_stage': ['', stage_key],
                'reason': ['', reason_str],
            },
            ip=ip,
            user_agent=user_agent,
        )

    return flag


def reopen_red_flag(flag_id, user, reason, target_status=None, ip=None, user_agent=''):
    """
    Coordinator-only authorized reopen process with mandatory reason & audit logging.
    Allows Initiator to modify Stage 1 (when target_status='Open' or is_reopened=True)
    or returns a closed/stuck workflow back into active processing.
    """
    roles = user_roles(user)
    if ROLE_PLANT_HEAD not in roles:
        raise PermissionDenied("Only Red Flag Coordinator can reopen a Red Flag.")

    reason_str = (reason or '').strip()
    if not reason_str:
        raise UnprocessableEntity({'reason': 'A formal justification reason is required to reopen a Red Flag.'})

    emp, actor_name = _actor_label_and_emp(user)

    with transaction.atomic():
        try:
            flag = RedFlag.objects.select_for_update().get(id=flag_id, deleted_at__isnull=True)
        except RedFlag.DoesNotExist:
            raise UnprocessableEntity("Red Flag not found.")

        old_status = flag.status
        valid_targets = {Status.OPEN, Status.CONTAINED, Status.IN_PROGRESS, Status.UNDER_SUSTENANCE}
        if target_status and target_status in valid_targets:
            new_status = target_status
        elif flag.status == Status.CLOSED:
            new_status = Status.IN_PROGRESS
        else:
            new_status = flag.status

        if new_status != Status.CLOSED:
            flag.sustenance_achieved = False
            if new_status in (Status.OPEN, Status.CONTAINED, Status.IN_PROGRESS):
                flag.qa_custodian_status = QaCustodianStatus.REVIEW_PENDING

        flag.status = new_status
        flag.is_reopened = True
        flag.reopen_count = (flag.reopen_count or 0) + 1
        flag.reopen_reason = reason_str
        flag.row_version += 1
        flag.save()

        RedFlagComment.objects.create(
            red_flag=flag,
            author=user,
            author_employee=emp,
            author_name=actor_name,
            author_role='Coordinator',
            comment_type='COORDINATOR_NOTE',
            body=f"Record reopened ({old_status} -> {new_status}): {reason_str}",
        )

        StageHistory.objects.create(
            red_flag=flag,
            stage='Detection' if new_status == Status.OPEN else 'CAPA',
            event='REOPENED',
            completed_at=timezone.now(),
            completed_by=emp,
            completed_by_name=actor_name,
            sign_off_role='Coordinator',
            notes=f"Reopened by Coordinator: {reason_str}",
            from_status=old_status,
            to_status=new_status,
        )

        RedFlagAuditLog.objects.create(
            red_flag=flag,
            actor=user,
            action='REOPENED',
            changes={
                'status': [old_status, new_status],
                'is_reopened': [False, True],
                'reopen_reason': ['', reason_str],
            },
            ip=ip,
            user_agent=user_agent,
        )

    return flag


def reassign_red_flag(flag_id, user, data, ip=None, user_agent=''):
    """
    Coordinator-only assignment/reassignment of Action Owner, Target Department, or QA Reviewer.
    """
    roles = user_roles(user)
    if ROLE_PLANT_HEAD not in roles:
        raise PermissionDenied("Only Red Flag Coordinator can reassign ownership.")

    reason_str = (data.get('reason') or '').strip()
    target_person_val = data.get('targetPerson') or data.get('target_person') or data.get('target_person_id')
    target_dept_val = data.get('targetDepartment') or data.get('target_department') or data.get('target_department_id')
    qa_custodian_val = data.get('qaCustodian') or data.get('qa_custodian') or data.get('qa_custodian_id')

    if not (target_person_val or target_dept_val or qa_custodian_val):
        raise UnprocessableEntity({'targetPerson': 'Specify at least a new Action Owner, Target Department, or QA Reviewer.'})

    emp, actor_name = _actor_label_and_emp(user)
    from .raise_red_flag import _is_uuid

    with transaction.atomic():
        try:
            flag = RedFlag.objects.select_for_update().get(id=flag_id, deleted_at__isnull=True)
        except RedFlag.DoesNotExist:
            raise UnprocessableEntity("Red Flag not found.")

        changes = {}

        if target_dept_val:
            dept = None
            if _is_uuid(target_dept_val):
                dept = Department.objects.filter(id=target_dept_val, is_active=True).first()
            else:
                dept = (
                    Department.objects.filter(name__icontains=str(target_dept_val).strip(), is_active=True).first()
                    or Department.objects.filter(code__iexact=str(target_dept_val).strip(), is_active=True).first()
                )
            if not dept:
                raise UnprocessableEntity({'targetDepartment': 'Invalid target department.'})
            if flag.target_department_id != dept.id:
                changes['target_department'] = [flag.target_department_name, dept.name]
                flag.target_department = dept
                flag.target_department_name = dept.name

        if target_person_val:
            new_tp = None
            if _is_uuid(target_person_val):
                new_tp = Employee.objects.filter(id=target_person_val, is_active=True).first()
            else:
                tp_str = str(target_person_val).strip()
                core = tp_str.split('(')[0].strip() if '(' in tp_str else tp_str
                new_tp = (
                    Employee.objects.filter(full_name__icontains=core, is_active=True).first()
                    or Employee.objects.filter(employee_code__iexact=tp_str, is_active=True).first()
                )
            if not new_tp:
                raise UnprocessableEntity({'targetPerson': 'Invalid Action Owner employee.'})
            if flag.target_person_id != new_tp.id:
                changes['target_person'] = [flag.target_person_name, new_tp.label]
                flag.target_person = new_tp
                flag.target_person_name = new_tp.label

        if qa_custodian_val:
            new_qc = None
            if _is_uuid(qa_custodian_val):
                new_qc = Employee.objects.filter(id=qa_custodian_val, is_active=True).first()
            else:
                qc_str = str(qa_custodian_val).strip()
                core = qc_str.split('(')[0].strip() if '(' in qc_str else qc_str
                new_qc = Employee.objects.filter(full_name__icontains=core, is_active=True).first()
            if not new_qc:
                raise UnprocessableEntity({'qaCustodian': 'Invalid QA Reviewer employee.'})
            if flag.qa_custodian_id != new_qc.id:
                changes['qa_custodian'] = [flag.qa_custodian_name, new_qc.label]
                flag.qa_custodian = new_qc
                flag.qa_custodian_name = new_qc.label

        if changes:
            if reason_str:
                changes['reason'] = ['', reason_str]
            flag.row_version += 1
            flag.save()

            summary_parts = [f"{k}: {v[0]} -> {v[1]}" for k, v in changes.items() if k != 'reason']
            note_text = f"Ownership updated ({'; '.join(summary_parts)})"
            if reason_str:
                note_text += f" — Reason: {reason_str}"

            RedFlagComment.objects.create(
                red_flag=flag,
                author=user,
                author_employee=emp,
                author_name=actor_name,
                author_role='Coordinator',
                comment_type='COORDINATOR_NOTE',
                body=note_text,
            )

            StageHistory.objects.create(
                red_flag=flag,
                stage='Detection',
                event='REASSIGNED',
                completed_at=timezone.now(),
                completed_by=emp,
                completed_by_name=actor_name,
                sign_off_role='Coordinator',
                notes=note_text,
                from_status=flag.status,
                to_status=flag.status,
            )

            RedFlagAuditLog.objects.create(
                red_flag=flag,
                actor=user,
                action='REASSIGNED',
                changes=changes,
                ip=ip,
                user_agent=user_agent,
            )

    return flag


def add_comment(flag_id, user, body, comment_type='COMMENT', ip=None, user_agent=''):
    """
    Adds a comment, clarification request/response, or Quality observation.
    Enforces role-appropriate comment_type and visibility.
    """
    body_str = (body or '').strip()
    if not body_str:
        raise UnprocessableEntity({'body': 'Comment text is required.'})

    mod_role, roles, _ = resolve_user_redflag_access(user)
    if not roles:
        raise PermissionDenied("You do not have access to the Red Flag module.")

    is_coordinator = ROLE_PLANT_HEAD in roles
    is_qa_reviewer = ROLE_QUALITY_CUSTODIAN in roles

    role_label = {
        MODULE_ROLE_COORDINATOR: 'Coordinator',
        MODULE_ROLE_QUALITY_REVIEWER: 'Quality Reviewer',
        MODULE_ROLE_ACTION_OWNER: 'Action Owner',
    }.get(mod_role, 'Initiator')

    valid_types = {c[0] for c in RedFlagComment.COMMENT_TYPE_CHOICES}
    c_type = (comment_type or 'COMMENT').upper().strip()
    if c_type not in valid_types:
        c_type = 'COMMENT'

    if c_type in ('QUALITY_OBSERVATION', 'RETURN_FEEDBACK') and not (is_qa_reviewer or is_coordinator):
        raise PermissionDenied("Only Quality Reviewer or Coordinator can post Quality observations or return feedback.")
    if c_type == 'COORDINATOR_NOTE' and not is_coordinator:
        raise PermissionDenied("Only Coordinator can post Coordinator notes.")

    emp, actor_name = _actor_label_and_emp(user)

    with transaction.atomic():
        try:
            flag = RedFlag.objects.select_for_update().prefetch_related('containment_attempts').get(id=flag_id, deleted_at__isnull=True)
        except RedFlag.DoesNotExist:
            raise UnprocessableEntity("Red Flag not found.")

        if not can_view_flag(user, flag):
            raise PermissionDenied("You do not have access to this Red Flag.")

        comment = RedFlagComment.objects.create(
            red_flag=flag,
            author=user,
            author_employee=emp,
            author_name=actor_name,
            author_role=role_label,
            comment_type=c_type,
            body=body_str,
        )

        flag_dirty = False
        if c_type == 'CLARIFICATION_REQUEST':
            flag.clarification_requested = True
            flag_dirty = True
        elif c_type == 'CLARIFICATION_RESPONSE' and flag.clarification_requested:
            flag.clarification_requested = False
            flag_dirty = True

        if flag_dirty:
            flag.row_version += 1
            flag.save(update_fields=['clarification_requested', 'row_version', 'updated_at'])

        RedFlagAuditLog.objects.create(
            red_flag=flag,
            actor=user,
            action='COMMENT_ADDED',
            changes={'comment_type': ['', c_type], 'body': ['', body_str[:250]]},
            ip=ip,
            user_agent=user_agent,
        )

    return flag, comment
