from typing import List, Tuple
from django.db.models import Q
from rest_framework import permissions
from django.contrib.auth import get_user_model

User = get_user_model()

# Legacy Django Group constants (backward compatible)
GROUP_QUALITY_CUSTODIAN = 'rf_quality_custodian'
GROUP_PLANT_HEAD = 'rf_plant_head'
GROUP_TARGET_PERSON = 'rf_target_person'

# Canonical Role Labels (internal + display)
ROLE_INITIATOR = 'Initiator'
ROLE_TARGET_PERSON = 'Target Person'
ROLE_ACTION_OWNER = 'Action Owner'
ROLE_QUALITY_CUSTODIAN = 'Quality Custodian'
ROLE_QUALITY_REVIEWER = 'Quality Reviewer'
ROLE_PLANT_HEAD = 'Plant Head'
ROLE_COORDINATOR = 'Coordinator'

# Canonical Module Role Codes from central `user_module_roles`
MODULE_ROLE_INITIATOR = 'initiator'
MODULE_ROLE_ACTION_OWNER = 'action_owner'
MODULE_ROLE_QUALITY_REVIEWER = 'quality_reviewer'
MODULE_ROLE_COORDINATOR = 'coordinator'
MODULE_ROLE_NONE = 'none'

VALID_REDFLAG_MODULE_ROLES = (
    MODULE_ROLE_INITIATOR,
    MODULE_ROLE_ACTION_OWNER,
    MODULE_ROLE_QUALITY_REVIEWER,
    MODULE_ROLE_COORDINATOR,
    MODULE_ROLE_NONE,
)


def resolve_user_redflag_access(user: User) -> Tuple[str, List[str], bool]:
    """
    Resolves `(module_role, legacy_roles_list, is_explicit_module_role)` for `user`.
    Cached on user instance for the duration of the request.

    Priority:
    1. Superuser / superadmin -> coordinator (all Red Flag roles)
    2. Central `user_module_roles` table:
       - `module_code='redflag'` row -> strict mapping (`initiator`, `action_owner`, `quality_reviewer`, `coordinator`, `none`)
       - legacy `module_code='safety_desk'` row -> `coordinator` maps to coordinator; `none` denies if no rf_* groups
       - if user has explicit rows for OTHER modules (e.g. kaizen/mps) and none for redflag/rf_* -> `none`
    3. Legacy Django `auth.Group` fallback (for isolated group-based unit tests)
    """
    if not user or not user.is_authenticated:
        return MODULE_ROLE_NONE, [], True

    if hasattr(user, '_cached_rf_access'):
        return user._cached_rf_access

    if getattr(user, 'is_superuser', False) or getattr(user, 'is_superadmin', False):
        res = (
            MODULE_ROLE_COORDINATOR,
            [ROLE_INITIATOR, ROLE_TARGET_PERSON, ROLE_QUALITY_CUSTODIAN, ROLE_PLANT_HEAD],
            True,
        )
        user._cached_rf_access = res
        return res

    # Inspect central user_module_roles safely (table exists in kaizen_db; may not exist in standalone SQLite)
    module_map = {}
    has_any_module_rows = False
    try:
        from accounts.models import UserModuleRole
        rows = list(UserModuleRole.objects.filter(user_id=user.id).values_list('module_code', 'role_name'))
        if rows:
            has_any_module_rows = True
            for mod_code, r_name in rows:
                module_map[(mod_code or '').lower()] = (r_name or '').lower()
    except Exception:
        pass

    user_groups = set(user.groups.values_list('name', flat=True))

    if 'redflag' in module_map:
        r_val = module_map['redflag']
        if r_val == MODULE_ROLE_COORDINATOR:
            res = (r_val, [ROLE_INITIATOR, ROLE_TARGET_PERSON, ROLE_QUALITY_CUSTODIAN, ROLE_PLANT_HEAD], True)
        elif r_val == MODULE_ROLE_QUALITY_REVIEWER:
            res = (r_val, [ROLE_QUALITY_CUSTODIAN], True)
        elif r_val == MODULE_ROLE_ACTION_OWNER:
            res = (r_val, [ROLE_TARGET_PERSON], True)
        elif r_val == MODULE_ROLE_INITIATOR:
            res = (r_val, [ROLE_INITIATOR], True)
        else:
            res = (MODULE_ROLE_NONE, [], True)
        user._cached_rf_access = res
        return res

    if 'safety_desk' in module_map:
        sd_val = module_map['safety_desk']
        if sd_val == MODULE_ROLE_COORDINATOR:
            res = (MODULE_ROLE_COORDINATOR, [ROLE_INITIATOR, ROLE_TARGET_PERSON, ROLE_QUALITY_CUSTODIAN, ROLE_PLANT_HEAD], True)
            user._cached_rf_access = res
            return res

    if has_any_module_rows and not (user_groups & {GROUP_PLANT_HEAD, GROUP_QUALITY_CUSTODIAN, GROUP_TARGET_PERSON}):
        # User has explicit module assignments for other modules, none for Red Flag -> No Access
        res = (MODULE_ROLE_NONE, [], True)
        user._cached_rf_access = res
        return res

    # Legacy group-based resolution
    roles = [ROLE_INITIATOR]
    mod_role = MODULE_ROLE_INITIATOR
    if GROUP_PLANT_HEAD in user_groups:
        roles.append(ROLE_PLANT_HEAD)
        mod_role = MODULE_ROLE_COORDINATOR
    if GROUP_QUALITY_CUSTODIAN in user_groups:
        roles.append(ROLE_QUALITY_CUSTODIAN)
        if mod_role != MODULE_ROLE_COORDINATOR:
            mod_role = MODULE_ROLE_QUALITY_REVIEWER
    if GROUP_TARGET_PERSON in user_groups:
        roles.append(ROLE_TARGET_PERSON)
        if mod_role == MODULE_ROLE_INITIATOR:
            mod_role = MODULE_ROLE_ACTION_OWNER

    res = (mod_role, roles, False)
    user._cached_rf_access = res
    return res


def get_redflag_module_role(user: User) -> str:
    mod_role, _, _ = resolve_user_redflag_access(user)
    return mod_role


def user_roles(user: User) -> List[str]:
    """
    Computes effective Red Flag roles for `user`.
    Cached on user instance for the duration of the request.
    """
    _, roles, _ = resolve_user_redflag_access(user)
    return roles


def is_coordinator_user(user: User) -> bool:
    return ROLE_PLANT_HEAD in user_roles(user)


def is_assigned_action_owner(user: User, flag) -> bool:
    """True if user is Coordinator or the explicitly assigned Target Person (Action Owner)."""
    mod_role, roles, is_explicit = resolve_user_redflag_access(user)
    if ROLE_PLANT_HEAD in roles:
        return True
    employee = getattr(user, 'employee_profile', None)
    if not employee or ROLE_TARGET_PERSON not in roles:
        return False
    target_person_id = getattr(flag, 'target_person_id', None) or getattr(getattr(flag, 'target_person', None), 'id', None)
    if target_person_id == employee.id:
        return True
    # Only allow department-wide fallback for legacy non-explicit group users
    target_dept_id = getattr(flag, 'target_department_id', None) or getattr(getattr(flag, 'target_department', None), 'id', None)
    if (not is_explicit) and target_dept_id == employee.department_id and ROLE_TARGET_PERSON in roles:
        return True
    return False


def can_view_flag(user: User, flag) -> bool:
    """
    Enforces record-level visibility rules:
    - Coordinator: all flags
    - Quality Reviewer: flags that have reached Quality stage (status != Open or have containment attempts)
    - Action Owner: flags assigned to them
    - Initiator: flags they raised
    """
    if not user or not user.is_authenticated:
        return False
    _, roles, is_explicit = resolve_user_redflag_access(user)
    if not roles:
        return False
    if ROLE_PLANT_HEAD in roles:
        return True

    employee = getattr(user, 'employee_profile', None)
    from .enums import Status

    if ROLE_QUALITY_CUSTODIAN in roles:
        if flag.status != Status.OPEN:
            return True
        if hasattr(flag, 'containment_attempts') and flag.containment_attempts.exists():
            return True

    if ROLE_TARGET_PERSON in roles and employee:
        if flag.target_person_id == employee.id:
            return True
        if (not is_explicit) and flag.target_department_id == employee.department_id:
            return True

    if ROLE_INITIATOR in roles and employee:
        if flag.raised_by_id == employee.id:
            return True

    return False


def filter_flags_for_user(qs, user: User):
    """
    Scopes a RedFlag QuerySet strictly to records `user` is permitted to see.
    """
    if not user or not user.is_authenticated:
        return qs.none()
    _, roles, is_explicit = resolve_user_redflag_access(user)
    if not roles:
        return qs.none()
    if ROLE_PLANT_HEAD in roles:
        return qs

    from .enums import Status
    employee = getattr(user, 'employee_profile', None)
    visibility_q = Q(pk__in=[])  # Start empty (always False)

    if ROLE_QUALITY_CUSTODIAN in roles:
        visibility_q |= (~Q(status=Status.OPEN) | Q(containment_attempts__isnull=False))

    if ROLE_TARGET_PERSON in roles and employee:
        visibility_q |= Q(target_person_id=employee.id)
        if not is_explicit:
            visibility_q |= Q(target_department_id=employee.department_id)

    if ROLE_INITIATOR in roles and employee:
        visibility_q |= Q(raised_by_id=employee.id)

    return qs.filter(visibility_q).distinct()


class HasRedFlagModuleAccess(permissions.BasePermission):
    """Denies access (403) if user has no Red Flag module role ('none')."""
    message = 'You do not have access to the Red Flag module.'

    def has_permission(self, request, view):
        return bool(user_roles(request.user))


class IsQualityCustodian(permissions.BasePermission):
    """
    Allows access only to Quality Reviewers or Red Flag Coordinators / superusers.
    """
    def has_permission(self, request, view):
        roles = user_roles(request.user)
        return ROLE_QUALITY_CUSTODIAN in roles or ROLE_PLANT_HEAD in roles


class IsPlantHead(permissions.BasePermission):
    """
    Allows access only to Red Flag Coordinators / Plant Heads / superusers.
    """
    def has_permission(self, request, view):
        return ROLE_PLANT_HEAD in user_roles(request.user)


class IsTargetPersonFor(permissions.BasePermission):
    """
    Object-level permission checking if user is the assigned Action Owner
    or Coordinator.
    """
    def has_object_permission(self, request, view, obj):
        return is_assigned_action_owner(request.user, obj)


def allowed_actions(user: User, flag) -> List[str]:
    """
    Computes list of allowed action strings for `user` on `flag`,
    enforcing both Role AND Workflow State.
    """
    if not user or not user.is_authenticated:
        return []

    if getattr(flag, 'deleted_at', None):
        return []

    _, roles, _ = resolve_user_redflag_access(user)
    if not roles:
        return []

    is_coordinator = ROLE_PLANT_HEAD in roles
    is_qa_reviewer = ROLE_QUALITY_CUSTODIAN in roles
    is_initiator = ROLE_INITIATOR in roles
    employee = getattr(user, 'employee_profile', None)
    is_raiser = bool(employee and flag.raised_by_id == employee.id)
    is_target = is_assigned_action_owner(user, flag)

    actions = []

    from .enums import Status, ContainmentStatus, CheckStatus

    # 1. editDetails (Stage 1 fields):
    # - Coordinator: always
    # - Initiator: ONLY if they raised it AND it was reopened via authorized reopen process
    # - Action Owner & Quality Reviewer: NEVER
    if is_coordinator:
        actions.append('editDetails')
    elif is_initiator and is_raiser and getattr(flag, 'is_reopened', False):
        actions.append('editDetails')

    # 2. Coordinator-only controls: delete, reassign, reopen, viewAuditTrail
    if is_coordinator:
        actions.append('delete')
        actions.append('reassign')
        actions.append('reopen')
        actions.append('viewAuditTrail')

    # 3. addComment (Clarifications, Observations, Comments)
    if can_view_flag(user, flag):
        actions.append('addComment')

    # 4. saveActionDraft (Stage 2 / 3 in-progress work by assigned Action Owner, or Coordinator)
    if is_coordinator and flag.status != Status.CLOSED:
        actions.append('saveActionDraft')
    elif is_target and flag.status in (Status.OPEN, Status.CONTAINED, Status.IN_PROGRESS):
        actions.append('saveActionDraft')

    # 5. submitContainment (Stage 2): Open status + assigned Action Owner or Coordinator
    if flag.status == Status.OPEN and (is_target or is_coordinator):
        actions.append('submitContainment')

    # 6. saveRootCause (Stage 3):
    # - Assigned Action Owner ONLY when status is Contained or In-Progress (after Stage 2)
    # - Coordinator when status is Contained, In-Progress, or Under-Sustenance
    # - Quality Reviewer CANNOT directly edit Action Owner Stage 3 submissions!
    current_attempt = getattr(flag, '_prefetched_current_containment', None)
    if current_attempt is None and hasattr(flag, 'containment_attempts'):
        if hasattr(flag, '_prefetched_objects_cache') and 'containment_attempts' in flag._prefetched_objects_cache:
            for att in flag.containment_attempts.all():
                if att.is_current:
                    current_attempt = att
                    break
        else:
            current_attempt = flag.containment_attempts.filter(is_current=True).first()

    has_non_rejected_containment = bool(current_attempt and current_attempt.status != ContainmentStatus.REJECTED)

    if is_coordinator and flag.status in (Status.CONTAINED, Status.IN_PROGRESS, Status.UNDER_SUSTENANCE) and has_non_rejected_containment:
        actions.append('saveRootCause')
    elif is_target and flag.status in (Status.CONTAINED, Status.IN_PROGRESS) and has_non_rejected_containment:
        actions.append('saveRootCause')

    # 7. approveContainment & rejectContainment: Quality Reviewer or Coordinator when status is Contained
    if flag.status == Status.CONTAINED and (is_qa_reviewer or is_coordinator) and has_non_rejected_containment:
        can_approve = True
        if not is_coordinator and employee and current_attempt and current_attempt.action_taken_by_id == employee.id:
            can_approve = False
        if can_approve:
            actions.append('approveContainment')
        actions.append('rejectContainment')

    # 8. returnForCorrections: Quality Reviewer or Coordinator can return Stage 2 or Stage 3 for corrections
    if flag.status in (Status.CONTAINED, Status.IN_PROGRESS) and (is_qa_reviewer or is_coordinator):
        actions.append('returnForCorrections')

    # 9. startSustenance (Stage 4 Quality Verification of CAPA):
    # Only when Action Owner has completed Stage 2 AND Stage 3 (status == In-Progress + valid containment + RCA)
    if flag.status == Status.IN_PROGRESS and (is_qa_reviewer or is_coordinator):
        rc = getattr(flag, 'root_cause', None)
        has_rca = bool(rc and rc.root_cause and rc.root_cause.strip() and rc.permanent_action and rc.permanent_action.strip())
        if has_non_rejected_containment and has_rca:
            actions.append('startSustenance')

    # 10. logAudit:1|2|3: Under-Sustenance + Quality Reviewer or Coordinator
    if flag.status == Status.UNDER_SUSTENANCE and (is_qa_reviewer or is_coordinator):
        checks = getattr(flag, '_prefetched_checks', None)
        if checks is None and hasattr(flag, 'sustenance_checks'):
            if hasattr(flag, '_prefetched_objects_cache') and 'sustenance_checks' in flag._prefetched_objects_cache:
                checks = {c.month: c for c in flag.sustenance_checks.all() if c.cycle_no == flag.sustenance_cycle}
            else:
                checks = {c.month: c for c in flag.sustenance_checks.filter(cycle_no=flag.sustenance_cycle)}

        if checks:
            m1 = checks.get(1)
            m2 = checks.get(2)
            m3 = checks.get(3)

            if m1 and (m1.status == CheckStatus.PENDING or is_coordinator):
                actions.append('logAudit:1')
            if m2 and m1 and m1.status == CheckStatus.PASSED and (m2.status == CheckStatus.PENDING or is_coordinator):
                actions.append('logAudit:2')
            if m3 and m2 and m2.status == CheckStatus.PASSED and (m3.status == CheckStatus.PENDING or is_coordinator):
                actions.append('logAudit:3')

    # 11. close & closeEarly: Under-Sustenance + Quality Reviewer (normal close) or Coordinator (normal + early override with reason)
    if flag.status == Status.UNDER_SUSTENANCE and (is_qa_reviewer or is_coordinator):
        if flag.sustenance_achieved:
            actions.append('close')
        elif is_coordinator:
            actions.append('closeEarly')

    # 12. Escalations: PPSR, Kaizen, 5S Red Tag (only if not closed and not already linked)
    if flag.status != Status.CLOSED:
        from .enums import EscalationModule
        if hasattr(flag, 'escalation_links'):
            linked_modules = {link.target_module for link in flag.escalation_links.all()}
        else:
            linked_modules = set()

        if (is_qa_reviewer or is_coordinator) and EscalationModule.PPSR not in linked_modules:
            actions.append('escalatePpsr')

        rc = getattr(flag, 'root_cause', None)
        has_permanent_action = bool(rc and rc.permanent_action and rc.permanent_action.strip())
        if (is_qa_reviewer or is_coordinator) and has_permanent_action and EscalationModule.KAIZEN not in linked_modules:
            actions.append('convertKaizen')

        has_suspect_qty = bool(current_attempt and current_attempt.suspect_qty > 0)
        if (is_target or is_qa_reviewer or is_coordinator) and has_suspect_qty and EscalationModule.FIVES_RED_TAG not in linked_modules:
            actions.append('linkFiveS')

    return actions
