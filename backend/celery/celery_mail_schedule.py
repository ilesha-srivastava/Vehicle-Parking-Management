from celery.schedules import crontab
from flask import current_app as app
from backend.celery.tasks import daily_email_reminder, monthly_email_reminder

celery_app = app.extensions["celery"]

@celery_app.on_after_configure.connect
def setup_periodic_tasks(sender, **kwargs):
    # Daily reminder at 5 PM
    sender.add_periodic_task(
        # crontab(minute="0", hour="17"),
        # for testing
        crontab(minute="*"),  
        daily_email_reminder.s(),
        name="daily_parking_reminder"
    )

    # Monthly reminder at 5 PM on the 1st day of each month
    sender.add_periodic_task(
        # crontab(minute="0", hour="17", day_of_month="1"),
        # for testing
        crontab(minute="*"),  # every 2 minutes
        monthly_email_reminder.s(),
        name="monthly_parking_summary"
    )