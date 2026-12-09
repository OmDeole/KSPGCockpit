from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import UserModuleRole
from redflag.models import (
    Department, Plant, Line, Station, ProductModel, Employee,
    Attachment, RedFlag, RedFlagConfig, RedFlagAuditLog,
)
from redflag.enums import RedFlagType, Severity, Category5M, AttachmentKind

User = get_user_model()


class RedFlagRoleAccessMatrixTests(TestCase):
    """
    Verifies role-wise AND workflow-state access enforcement for:
    1. Red Flag Initiator (initiator)
    2. Red Flag Action Owner (action_owner)
    3. Red Flag Quality Reviewer (quality_reviewer)
    4. Red Flag Coordinator (coordinator)
    5. No Access / Other SFC module user (none)
    """

    def setUp(self):
        self.client = APIClient()

        # Master data
        self.dept_prod = Department.objects.create(code='PROD_RBAC', name='Production RBAC', can_originate=True, can_be_target=True)
        self.dept_maint = Department.objects.create(code='MAINT_RBAC', name='Maintenance RBAC', can_originate=True, can_be_target=True)
        self.dept_locked = Department.objects.create(code='LOCKED_RBAC', name='Restricted Dept', can_originate=True, can_be_target=False)
        self.plant = Plant.objects.create(code='RFM1', name='MF1 RBAC', is_active=True)
        self.line = Line.objects.create(plant=self.plant, name='Line RBAC')
        self.station = Station.objects.create(line=self.line, name='OP-RBAC-1')
        self.model = ProductModel.objects.create(name='Model RBAC')

        self.config = RedFlagConfig.get_config()
        self.config.enforce_sustenance_schedule = False
        self.config.save()

        # Users
        self.u_initiator = User.objects.create_user(username='rf_init_1', employee_id='EMP_RF_I1', password='pw')
        self.u_initiator_2 = User.objects.create_user(username='rf_init_2', employee_id='EMP_RF_I2', password='pw')
        self.u_owner = User.objects.create_user(username='rf_owner_1', employee_id='EMP_RF_O1', password='pw')
        self.u_owner_other = User.objects.create_user(username='rf_owner_2', employee_id='EMP_RF_O2', password='pw')
        self.u_quality = User.objects.create_user(username='rf_qa_1', employee_id='EMP_RF_Q1', password='pw')
        self.u_coord = User.objects.create_user(username='rf_coord_1', employee_id='EMP_RF_C1', password='pw')
        self.u_none = User.objects.create_user(username='rf_none_1', employee_id='EMP_RF_N1', password='pw')

        # Module role assignments in shared user_module_roles
        now = timezone.now()
        UserModuleRole.objects.create(user=self.u_initiator, module_code='redflag', role_name='initiator', mini_factory='MF1', assigned_at=now)
        UserModuleRole.objects.create(user=self.u_initiator_2, module_code='redflag', role_name='initiator', mini_factory='MF1', assigned_at=now)
        UserModuleRole.objects.create(user=self.u_owner, module_code='redflag', role_name='action_owner', mini_factory='MF1', assigned_at=now)
        UserModuleRole.objects.create(user=self.u_owner_other, module_code='redflag', role_name='action_owner', mini_factory='MF1', assigned_at=now)
        UserModuleRole.objects.create(user=self.u_quality, module_code='redflag', role_name='quality_reviewer', mini_factory='MF1', assigned_at=now)
        UserModuleRole.objects.create(user=self.u_coord, module_code='redflag', role_name='coordinator', mini_factory='ALL', assigned_at=now)
        UserModuleRole.objects.create(user=self.u_none, module_code='redflag', role_name='none', mini_factory='MF1', assigned_at=now)

        # Employees
        self.emp_init = Employee.objects.create(user=self.u_initiator, employee_code='EMP_RF_I1', full_name='Init One', designation='Op', department=self.dept_prod, plant=self.plant)
        self.emp_init_2 = Employee.objects.create(user=self.u_initiator_2, employee_code='EMP_RF_I2', full_name='Init Two', designation='Op', department=self.dept_prod, plant=self.plant)
        self.emp_owner = Employee.objects.create(user=self.u_owner, employee_code='EMP_RF_O1', full_name='Owner One', designation='Lead', department=self.dept_maint, plant=self.plant)
        self.emp_owner_other = Employee.objects.create(user=self.u_owner_other, employee_code='EMP_RF_O2', full_name='Owner Two', designation='Lead', department=self.dept_maint, plant=self.plant)
        self.emp_qa = Employee.objects.create(user=self.u_quality, employee_code='EMP_RF_Q1', full_name='Quality One', designation='QA', department=self.dept_prod, plant=self.plant)
        self.emp_coord = Employee.objects.create(user=self.u_coord, employee_code='EMP_RF_C1', full_name='Coord One', designation='Head', department=self.dept_prod, plant=self.plant)

        self.plant.default_qa_custodian = self.emp_qa
        self.plant.plant_head = self.emp_coord
        self.plant.save()

        self.att_t0 = Attachment.objects.create(kind=AttachmentKind.T0_EVIDENCE, bucket='b', object_key='rbac_t0.jpg', original_name='t0.jpg', uploaded_by=self.u_initiator)
        self.att_t1 = Attachment.objects.create(kind=AttachmentKind.T1_CONTAINMENT, bucket='b', object_key='rbac_t1.jpg', original_name='t1.jpg', uploaded_by=self.u_owner)
        self.att_cl = Attachment.objects.create(kind=AttachmentKind.CLOSURE_EVIDENCE, bucket='b', object_key='rbac_cl.jpg', original_name='cl.jpg', uploaded_by=self.u_quality)

    def _raise_flag(self, user, target_emp=None):
        self.client.force_authenticate(user=user)
        return self.client.post('/api/redflags', {
            'description': 'Defect observed on line',
            'evidenceAttachmentId': str(self.att_t0.id),
            'plant': str(self.plant.id),
            'line': str(self.line.id),
            'station': str(self.station.id),
            'model': str(self.model.id),
            'redFlagType': RedFlagType.QUALITY,
            'severity': Severity.MAJOR,
            'category5M': Category5M.MACHINE,
            'targetDepartment': str(self.dept_maint.id),
            'targetPerson': str((target_emp or self.emp_owner).id),
            'qaCustodian': str(self.emp_qa.id),
        }, format='json')

    def test_no_access_user_is_blocked_everywhere(self):
        self.client.force_authenticate(user=self.u_none)
        self.assertEqual(self.client.get('/api/redflags').status_code, 403)
        self.assertEqual(self.client.get('/api/redflags/me').status_code, 403)
        self.assertEqual(self.client.post('/api/redflags', {}, format='json').status_code, 403)

    def test_create_permissions_and_routing_rules(self):
        # Action Owner cannot raise a new Red Flag
        res_owner = self._raise_flag(self.u_owner)
        self.assertEqual(res_owner.status_code, 403)

        # Quality Reviewer cannot initiate on behalf of another or raise
        res_qa = self._raise_flag(self.u_quality)
        self.assertEqual(res_qa.status_code, 403)

        # Initiator cannot target a department with can_be_target=False
        self.client.force_authenticate(user=self.u_initiator)
        bad_route = self.client.post('/api/redflags', {
            'description': 'Routing test',
            'evidenceAttachmentId': str(self.att_t0.id),
            'plant': str(self.plant.id),
            'line': str(self.line.id),
            'station': str(self.station.id),
            'model': str(self.model.id),
            'redFlagType': RedFlagType.QUALITY,
            'severity': Severity.MAJOR,
            'category5M': Category5M.MACHINE,
            'targetDepartment': str(self.dept_locked.id),
            'targetPerson': str(self.emp_owner.id),
        }, format='json')
        self.assertEqual(bad_route.status_code, 422)

        # Valid Initiator submission succeeds
        res_ok = self._raise_flag(self.u_initiator)
        self.assertEqual(res_ok.status_code, 201)

    def test_visibility_scoping_across_roles(self):
        # Flag 1 raised by Init 1 assigned to Owner 1 (Open)
        r1 = self._raise_flag(self.u_initiator, self.emp_owner).json()['data']
        # Flag 2 raised by Init 2 assigned to Owner 2 (Open)
        r2 = self._raise_flag(self.u_initiator_2, self.emp_owner_other).json()['data']

        # Initiator 1 sees ONLY Flag 1, 403 on Flag 2
        self.client.force_authenticate(user=self.u_initiator)
        list_i1 = self.client.get('/api/redflags').json()['data']['results'] if isinstance(self.client.get('/api/redflags').json()['data'], dict) else self.client.get('/api/redflags').json()['data']
        self.assertEqual([x['id'] for x in list_i1], [r1['id']])
        self.assertEqual(self.client.get(f"/api/redflags/{r2['id']}").status_code, 403)

        # Owner 1 sees ONLY Flag 1, 403 on Flag 2
        self.client.force_authenticate(user=self.u_owner)
        res_o1 = self.client.get('/api/redflags').json()['data']
        items_o1 = res_o1['results'] if isinstance(res_o1, dict) else res_o1
        self.assertEqual([x['id'] for x in items_o1], [r1['id']])
        self.assertEqual(self.client.get(f"/api/redflags/{r2['id']}").status_code, 403)

        # Quality Reviewer CANNOT see Open flags that have NOT reached Quality stage yet
        self.client.force_authenticate(user=self.u_quality)
        res_qa = self.client.get('/api/redflags').json()['data']
        items_qa = res_qa['results'] if isinstance(res_qa, dict) else res_qa
        self.assertEqual(items_qa, [])
        self.assertEqual(self.client.get(f"/api/redflags/{r1['id']}").status_code, 403)

        # Coordinator sees ALL flags
        self.client.force_authenticate(user=self.u_coord)
        res_coord = self.client.get('/api/redflags').json()['data']
        items_coord = res_coord['results'] if isinstance(res_coord, dict) else res_coord
        ids_coord = {x['id'] for x in items_coord}
        self.assertIn(r1['id'], ids_coord)
        self.assertIn(r2['id'], ids_coord)

    def test_role_and_workflow_state_restrictions(self):
        flag = self._raise_flag(self.u_initiator, self.emp_owner).json()['data']
        fid = flag['id']

        # Initiator CANNOT edit submitted Stage 1 without authorized reopen
        self.client.force_authenticate(user=self.u_initiator)
        res_edit_locked = self.client.patch(f'/api/redflags/{fid}', {
            'description': 'Tamper after submit',
            'rowVersion': flag['rowVersion'],
        }, format='json')
        self.assertEqual(res_edit_locked.status_code, 403)

        # Initiator CANNOT submit Stage 2 containment
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/containment', {
            'quarantineLocation': 'Bay 1',
            'containmentAction': 'Trying containment',
            'countermeasurePhotoId': str(self.att_t1.id),
        }, format='json').status_code, 403)

        # Unrelated Action Owner CANNOT save draft or submit containment
        self.client.force_authenticate(user=self.u_owner_other)
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/action-draft', {'remarks': 'hack'}, format='json').status_code, 403)
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/containment', {
            'quarantineLocation': 'Bay 1',
            'containmentAction': 'Other owner',
            'countermeasurePhotoId': str(self.att_t1.id),
        }, format='json').status_code, 403)

        # Assigned Action Owner CAN save draft, CANNOT edit Stage 1, CANNOT bypass Stage 4
        self.client.force_authenticate(user=self.u_owner)
        res_draft = self.client.post(f'/api/redflags/{fid}/action-draft', {
            'containment': {'containmentAction': 'WIP draft'}
        }, format='json')
        self.assertEqual(res_draft.status_code, 200)
        self.assertEqual(res_draft.json()['data']['actionDraft']['containment']['containmentAction'], 'WIP draft')

        self.assertEqual(self.client.patch(f'/api/redflags/{fid}', {
            'description': 'Owner changing Stage 1',
            'rowVersion': res_draft.json()['data']['rowVersion'],
        }, format='json').status_code, 403)

        # Assigned Action Owner submits Stage 2 Containment -> Contained
        res_s2 = self.client.post(f'/api/redflags/{fid}/containment', {
            'quarantineLocation': 'Red Bay 1',
            'containmentAction': 'Contained all parts',
            'countermeasurePhotoId': str(self.att_t1.id),
        }, format='json')
        self.assertEqual(res_s2.status_code, 200)
        self.assertEqual(res_s2.json()['data']['status'], 'Contained')

        # Now flag has reached Quality stage -> Quality Reviewer CAN see it!
        self.client.force_authenticate(user=self.u_quality)
        self.assertEqual(self.client.get(f'/api/redflags/{fid}').status_code, 200)

        # Quality Reviewer CANNOT modify Action Owner Stage 3 submission directly
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/root-cause', {
            'rootCause5Why': 'QA tampering',
            'systematicPermanentAction': 'QA action',
        }, format='json').status_code, 403)

        # Quality Reviewer CANNOT start sustenance (Stage 4 CAPA approval) BEFORE Action Owner submits Stage 3!
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/sustenance/start', {}, format='json').status_code, 422)

        # Quality Reviewer requests clarification -> Initiator adds clarification response
        res_clar_req = self.client.post(f'/api/redflags/{fid}/comments', {
            'commentType': 'CLARIFICATION_REQUEST',
            'body': 'Please clarify batch serial range.',
        }, format='json')
        self.assertEqual(res_clar_req.status_code, 201)
        self.assertTrue(res_clar_req.json()['data']['clarificationRequested'])

        self.client.force_authenticate(user=self.u_initiator)
        res_clar_resp = self.client.post(f'/api/redflags/{fid}/comments', {
            'commentType': 'CLARIFICATION_RESPONSE',
            'body': 'Batch serial range is 4401-4420.',
        }, format='json')
        self.assertEqual(res_clar_resp.status_code, 201)
        self.assertFalse(res_clar_resp.json()['data']['clarificationRequested'])

        # Action Owner completes Stage 3 Root Cause -> In-Progress
        self.client.force_authenticate(user=self.u_owner)
        res_s3 = self.client.post(f'/api/redflags/{fid}/root-cause', {
            'rootCause5Why': 'Sensor loose',
            'systematicPermanentAction': 'Added locknut and interlock',
        }, format='json')
        self.assertEqual(res_s3.status_code, 200)
        self.assertEqual(res_s3.json()['data']['status'], 'In-Progress')

        # Quality Reviewer returns Stage 3 for corrections -> remarks recorded, Action Owner can resubmit
        self.client.force_authenticate(user=self.u_quality)
        res_ret = self.client.post(f'/api/redflags/{fid}/return', {
            'reason': 'Please include torque check SOP revision detail.',
            'targetStage': 'rootcause',
        }, format='json')
        self.assertEqual(res_ret.status_code, 200)
        self.assertEqual(res_ret.json()['data']['qaCustodianNotes'], 'Please include torque check SOP revision detail.')

        # Quality Reviewer approves Stage 4 CAPA -> Under-Sustenance
        self.client.force_authenticate(user=self.u_quality)
        res_start = self.client.post(f'/api/redflags/{fid}/sustenance/start', {'notes': 'CAPA verified'}, format='json')
        self.assertEqual(res_start.status_code, 200)
        self.assertEqual(res_start.json()['data']['status'], 'Under-Sustenance')

        # Once Under-Sustenance, Action Owner CANNOT edit Stage 3 anymore
        self.client.force_authenticate(user=self.u_owner)
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/root-cause', {
            'rootCause5Why': 'Late edit',
            'systematicPermanentAction': 'Late edit',
        }, format='json').status_code, 403)

    def test_coordinator_reassign_reopen_audit_and_override_reason(self):
        flag = self._raise_flag(self.u_initiator, self.emp_owner).json()['data']
        fid = flag['id']

        # Non-coordinator cannot reassign or reopen
        self.client.force_authenticate(user=self.u_owner)
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/reassign', {'targetPerson': str(self.emp_owner_other.id)}, format='json').status_code, 403)
        self.assertEqual(self.client.post(f'/api/redflags/{fid}/reopen', {'reason': 'self reopen'}, format='json').status_code, 403)

        # Coordinator reassigns Action Owner to Owner 2
        self.client.force_authenticate(user=self.u_coord)
        res_re = self.client.post(f'/api/redflags/{fid}/reassign', {
            'targetPerson': str(self.emp_owner_other.id),
            'reason': 'Owner 1 on leave',
        }, format='json')
        self.assertEqual(res_re.status_code, 200)
        self.assertEqual(res_re.json()['data']['targetPersonId'], str(self.emp_owner_other.id))

        # Reopen requires reason (empty reason -> 400 or 422)
        res_bad_reopen = self.client.post(f'/api/redflags/{fid}/reopen', {'reason': ''}, format='json')
        self.assertIn(res_bad_reopen.status_code, (400, 422))

        # Coordinator reopens with reason -> Initiator can now edit once, then re-locks
        res_reopen = self.client.post(f'/api/redflags/{fid}/reopen', {
            'reason': 'Fix station typo',
            'targetStatus': 'Open',
        }, format='json')
        self.assertEqual(res_reopen.status_code, 200)
        reopened = res_reopen.json()['data']
        self.assertTrue(reopened['isReopened'])

        self.client.force_authenticate(user=self.u_initiator)
        res_edit_ok = self.client.patch(f'/api/redflags/{fid}', {
            'description': 'Corrected defect statement after reopen',
            'rowVersion': reopened['rowVersion'],
        }, format='json')
        self.assertEqual(res_edit_ok.status_code, 200)
        edited = res_edit_ok.json()['data']
        self.assertFalse(edited['isReopened'])

        # Second edit without another reopen is blocked
        res_edit_2 = self.client.patch(f'/api/redflags/{fid}', {
            'description': 'Another edit',
            'rowVersion': edited['rowVersion'],
        }, format='json')
        self.assertEqual(res_edit_2.status_code, 403)

        # Coordinator can inspect full audit trail
        self.client.force_authenticate(user=self.u_coord)
        res_audit = self.client.get(f'/api/redflags/{fid}/audit-logs')
        self.assertEqual(res_audit.status_code, 200)
        actions_logged = [a['action'] for a in res_audit.json()['data']]
        self.assertIn('REASSIGNED', actions_logged)
        self.assertIn('REOPENED', actions_logged)
        self.assertIn('EDITED', actions_logged)
