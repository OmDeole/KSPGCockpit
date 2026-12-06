from decimal import Decimal
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0013_linecapacitymaster'),
    ]

    operations = [
        migrations.CreateModel(
            name='LineCapacityConfig',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('config_key', models.CharField(default='default', max_length=50, unique=True)),
                (
                    'default_efficiency',
                    models.DecimalField(
                        decimal_places=4,
                        default=Decimal('0.8000'),
                        help_text='Default efficiency ratio (0.8000 = 80%) when an FG has no explicit efficiency',
                        max_digits=5,
                    ),
                ),
                (
                    'hours_per_shift',
                    models.DecimalField(
                        decimal_places=2,
                        default=Decimal('7.50'),
                        help_text='Working hours per shift (default 7.50)',
                        max_digits=4,
                    ),
                ),
                (
                    'shifts_per_day',
                    models.PositiveSmallIntegerField(
                        default=3,
                        help_text='Number of shifts per working day (default 3)',
                    ),
                ),
                ('updated_by', models.CharField(blank=True, default='', max_length=150)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'Line Capacity Config',
                'verbose_name_plural': 'Line Capacity Configs',
                'db_table': 'line_capacity_config',
            },
        ),
        migrations.CreateModel(
            name='LineSundayOverride',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('line', models.CharField(db_index=True, max_length=100)),
                ('sunday_enabled', models.BooleanField(default=False)),
                ('updated_by', models.CharField(blank=True, default='', max_length=150)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                (
                    'week',
                    models.ForeignKey(
                        db_column='week_code',
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='line_sunday_overrides',
                        to='core.weekdefinition',
                        to_field='week_code',
                    ),
                ),
            ],
            options={
                'verbose_name': 'Line Sunday Override',
                'verbose_name_plural': 'Line Sunday Overrides',
                'db_table': 'line_sunday_override',
                'ordering': ['week__week_code', 'line'],
                'constraints': [
                    models.UniqueConstraint(
                        fields=('line', 'week'),
                        name='unique_line_sunday_per_week',
                    )
                ],
            },
        ),
    ]

