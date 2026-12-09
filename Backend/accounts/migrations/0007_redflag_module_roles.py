# Generated additive non-destructive migration for dedicated Red Flag roles

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0006_alter_usermodulerole_role_name'),
    ]

    operations = [
        migrations.AlterField(
            model_name='usermodulerole',
            name='module_code',
            field=models.CharField(
                choices=[
                    ('kaizen', 'Kaizen Continuous Improvement'),
                    ('fives', '5S Workplace Organization'),
                    ('ppsr', 'PPSR Problem Solving'),
                    ('safety_desk', 'Safety Desk & Red Flags'),
                    ('redflag', 'Red Flag Quality Portal'),
                    ('tpm', 'TPM Total Productive Maintenance'),
                    ('mps', 'MPS Supply Chain & Inventory'),
                    ('checklist', 'Checklist Daily Work Management'),
                ],
                max_length=50,
            ),
        ),
        migrations.AlterField(
            model_name='usermodulerole',
            name='role_name',
            field=models.CharField(
                choices=[
                    ('initiator', 'Initiator / Operator'),
                    ('action_owner', 'Red Flag Action Owner'),
                    ('quality_reviewer', 'Red Flag Quality Reviewer'),
                    ('committee', 'Committee Member / Reviewer'),
                    ('coordinator', 'Module Coordinator / Lead'),
                    ('admin', 'Module Administrator'),
                    ('demand_planner', 'Demand Planner'),
                    ('supply_planner', 'Supply / Buyer'),
                    ('production', 'Production & Shop Floor'),
                    ('management', 'Plant Management'),
                    ('operator', 'Checklist Operator / Verification'),
                    ('none', 'No Access Required'),
                ],
                default='initiator',
                max_length=50,
            ),
        ),
    ]
