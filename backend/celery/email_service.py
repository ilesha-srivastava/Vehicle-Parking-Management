import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

SMTP_SERVER = "localhost"     # MailHog runs SMTP here
SMTP_PORT = 1025              # MailHog SMTP port
SENDER_EMAIL = "noreply@parkingapp.com"  # Fake sender for testing

def send_email(to, subject, content):
    msg = MIMEMultipart()
    msg["From"] = SENDER_EMAIL
    msg["To"] = to
    msg["Subject"] = subject

    msg.attach(MIMEText(content, "html"))

    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
        server.send_message(msg)
