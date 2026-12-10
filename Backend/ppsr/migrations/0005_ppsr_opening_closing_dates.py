"""
Add opening_date (final PPSR submission date) and closing_date
(final committee closing date) to PpsrReport, and backfill existing records.
"""

from django.db import migrations, models
from django.utils import timezone


def _to_local_date(dt):
    if dt is None:
        return None
    if timezone.is_aware(dt):
        return timezone.localdate(dt)
    return dt.date()


def backfill_opening_closing_dates(apps, schema_editor):
    PpsrReport = apps.get_model('ppsr', 'PpsrReport')
    for report in PpsrReport.objects.all():
        updated_fields = []
        if report.status != 'Draft' and report.opening_date is None:
            report.opening_date = (
                _to_local_date(report.created_at)
                or report.discovered_on
                or timezone.localdate()
            )
            updated_fields.append('opening_date')

        if report.status == 'Closed' and report.closing_date is None:
            report.closing_date = (
                report.committee_decision_date
                or report.ppsr_end_date
                or _to_local_date(report.updated_at)
                or timezone.localdate()
            )
            updated_fields.append('closing_date')

        if updated_fields:
            report.save(update_fields=updated_fields)


def reverse_backfill(apps, schema_editor):
    # Fields will be dropped on reverse schema migration; no-op needed.
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('ppsr', '0004_ppsr_draft_status'),
    ]

    operations = [
        migrations.AddField(
            model_name='ppsrreport',
            name='opening_date',
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='ppsrreport',
            name='closing_date',
            field=models.DateField(blank=True, null=True),
        ),
        migrations.RunPython(backfill_opening_closing_dates, reverse_backfill),
    ]
