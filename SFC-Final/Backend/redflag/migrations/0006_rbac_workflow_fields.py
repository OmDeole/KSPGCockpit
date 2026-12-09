# Generated additive non-destructive migration for Red Flag RBAC workflow controls & comments

import uuid
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('redflag', '0005_escalationlink'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name='redflag',
            name='is_reopened',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='redflag',
            name='reopen_count',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='redflag',
            name='reopen_reason',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='redflag',
            name='action_draft',
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name='redflag',
            name='clarification_requested',
            field=models.BooleanField(default=False),
        ),
        migrations.AlterField(
            model_name='stagehistory',
            name='event',
            field=models.CharField(
                choices=[
                    ('RAISED', 'Raised'),
                    ('CONTAINMENT_SUBMITTED', 'Containment Submitted'),
                    ('CONTAINMENT_APPROVED', 'Containment Approved'),
                    ('CONTAINMENT_REJECTED', 'Containment Rejected'),
                    ('RCA_SUBMITTED', 'RCA Submitted'),
                    ('CAPA_VERIFIED', 'CAPA Verified'),
                    ('SUSTENANCE_STARTED', 'Sustenance Started'),
                    ('AUDIT_LOGGED', 'Audit Logged'),
                    ('CLOSED', 'Closed'),
                    ('ESCALATED', 'Escalated'),
                    ('ACTION_RETURNED', 'Action Returned for Corrections'),
                    ('REOPENED', 'Reopened'),
                    ('REASSIGNED', 'Owner Reassigned'),
                    ('COMMENT_ADDED', 'Comment / Clarification Added'),
                    ('OVERRIDE', 'Coordinator Override'),
                ],
                max_length=30,
            ),
        ),
        migrations.CreateModel(
            name='RedFlagComment',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('author_name', models.CharField(max_length=200)),
                ('author_role', models.CharField(blank=True, default='', max_length=50)),
                ('comment_type', models.CharField(
                    choices=[
                        ('COMMENT', 'Comment'),
                        ('CLARIFICATION_REQUEST', 'Clarification Requested'),
                        ('CLARIFICATION_RESPONSE', 'Clarification Response'),
                        ('QUALITY_OBSERVATION', 'Quality Observation'),
                        ('RETURN_FEEDBACK', 'Return / Rejection Feedback'),
                        ('COORDINATOR_NOTE', 'Coordinator Note'),
                    ],
                    default='COMMENT',
                    max_length=30,
                )),
                ('body', models.TextField()),
                ('author', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to=settings.AUTH_USER_MODEL)),
                ('author_employee', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='redflag.employee')),
                ('red_flag', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='comments', to='redflag.redflag')),
            ],
            options={
                'ordering': ['created_at'],
            },
        ),
    ]
