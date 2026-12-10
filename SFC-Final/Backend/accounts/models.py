from django.contrib.auth.models import AbstractUser
from django.db import models


class Role(models.Model):
    """
    Unmanaged reference to the central PostgreSQL 'roles' table in kaizen_db.
    """
    name = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        db_table = 'roles'
        managed = False

    def __str__(self):
        return self.name


class CustomUser(AbstractUser):
    """
    Unmanaged reference to the central PostgreSQL 'users' table in kaizen_db.
    Matches the schema defined in Backend/accounts/models.py so that
    JWT authentication and foreign key relationships link seamlessly
    with the shared user database.
    """
    employee_id = models.CharField(max_length=50, blank=True)
    department = models.CharField(max_length=100, blank=True)
    designation = models.CharField(max_length=100, blank=True)
    plant = models.CharField(max_length=100, blank=True)
    area = models.CharField(max_length=100, blank=True)
    mini_factory = models.CharField(max_length=50, blank=True, default='MF1')
    role = models.ForeignKey(
        Role,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='users',
    )
    phone = models.CharField(max_length=20, blank=True)
    is_active_employee = models.BooleanField(default=True)
    must_change_password = models.BooleanField(default=False)

    class Meta:
        db_table = 'users'
        managed = False

    @property
    def is_superadmin(self) -> bool:
        if not self.is_authenticated:
            return False
        return bool(self.is_superuser or (self.role_id and self.role and self.role.name == 'superadmin'))

    def __str__(self):
        return f"{self.username} ({self.employee_id or self.email})"


class UserModuleRole(models.Model):
    """
    Unmanaged reference to central 'user_module_roles' table in kaizen_db.
    Allows Red Flag service to resolve real-time module role assignments
    ('initiator', 'action_owner', 'quality_reviewer', 'coordinator', 'none').
    """
    user = models.ForeignKey(
        CustomUser,
        on_delete=models.CASCADE,
        related_name='module_roles',
    )
    module_code = models.CharField(max_length=50)
    role_name = models.CharField(max_length=50, default='initiator')
    mini_factory = models.CharField(max_length=50, default='MF1')
    assigned_at = models.DateTimeField()

    class Meta:
        db_table = 'user_module_roles'
        managed = False

    def __str__(self):
        return f"{self.user_id} -> {self.module_code}: {self.role_name}"
