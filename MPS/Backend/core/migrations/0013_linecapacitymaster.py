import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0012_stockreport_snapshot_fields'),
    ]

    operations = [
        migrations.AlterField(
            model_name='uploadbatch',
            name='upload_type',
            field=models.CharField(
                choices=[
                    ('BOM_UPLOAD', 'BOM Upload'),
                    ('MONTHLY_PLAN', 'Monthly Plan'),
                    ('MB51_REPORT', 'MB51 Report'),
                    ('STOCK_REPORT', 'Stock Report'),
                    ('VENDOR_DELIVERY_SCHEDULE', 'Vendor Delivery Schedule'),
                    ('LINE_CAPACITY', 'Line Capacity'),
                    ('OTHER', 'Other Upload'),
                ],
                max_length=50,
            ),
        ),
        migrations.CreateModel(
            name='LineCapacityMaster',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                (
                    'max_output_per_hr',
                    models.DecimalField(
                        decimal_places=2,
                        help_text='Theoretical 100% output rate (units per hour)',
                        max_digits=10,
                    ),
                ),
                (
                    'efficiency',
                    models.DecimalField(
                        blank=True,
                        decimal_places=2,
                        default=None,
                        help_text='Line efficiency percentage (nullable; defaults to 80% when null)',
                        max_digits=5,
                        null=True,
                    ),
                ),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                (
                    'fg',
                    models.OneToOneField(
                        db_column='fg_code',
                        help_text='Finished Good header (FK to bom_fg_header)',
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='capacity_master',
                        to='core.bomfgheader',
                        to_field='fg_code',
                    ),
                ),
            ],
            options={
                'verbose_name': 'Line Capacity Master',
                'verbose_name_plural': 'Line Capacity Masters',
                'db_table': 'line_capacity_master',
                'ordering': ['fg__line', 'fg__fg_code'],
            },
        ),
    ]
