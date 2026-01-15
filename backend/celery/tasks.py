from celery import shared_task
from backend.models import Transaction, User, ParkingLot, ParkingSpot, Vehicle
import csv
import io
from datetime import datetime, timedelta
from backend.celery.email_service import send_email

@shared_task(bind=True, ignore_result=False)
def create_csv(self, user_id):
    records = Transaction.query.filter_by(user_id=user_id).all()
    
    task_id = self.request.id
    filename = f"parking_{user_id}_{task_id}.csv"

    # Define column order
    column_names = ['id', 'user_id', 'lot_name', 'spot_name', 'vehicle_number', 'park_time', 'leave_time', 'duration', 'cost', 'payment_mode']
    
    # Create CSV in memory
    csv_buffer = io.StringIO()
    writer = csv.DictWriter(csv_buffer, fieldnames=column_names)
    
    # Write header
    writer.writeheader()
    
    # Write data rows
    for transaction in records:
        lot = ParkingLot.query.get(transaction.lot_id)
        spot = ParkingSpot.query.get(transaction.spot_id)
        vehicle = Vehicle.query.get(transaction.vehicle_id)
        
        row = {
            'id': transaction.id,
            'user_id': transaction.user_id,
            'lot_name': lot.lot_name if lot else 'N/A',
            'spot_name': spot.spot_number if spot else 'N/A',
            'vehicle_number': vehicle.plate_number if vehicle else 'N/A',
            'park_time': transaction.park_time,
            'leave_time': transaction.leave_time,
            'duration': transaction.duration,
            'cost': transaction.cost,
            'payment_mode': transaction.payment_mode
        }
        writer.writerow(row)
    
    # Write to file
    with open(f"./backend/celery/user-downloads/{filename}", "w", newline='') as f:
        f.write(csv_buffer.getvalue())

    return filename


@shared_task(ignore_result=True)
def daily_email_reminder():
    print("Daily email reminder task started")
    today = datetime.utcnow().date()  
    start = datetime.combine(today, datetime.min.time())
    end = datetime.combine(today + timedelta(days=1), datetime.min.time())
    
    users = User.query.all()
    for u in users:
        # Skip admins
        if any(r.name == "admin" for r in u.roles):
            continue

        # today parking status
        parked_today = Transaction.query.filter(
            Transaction.user_id == u.id,
            Transaction.park_time >= start,
            Transaction.park_time < end
        ).first() is not None

        # Sending reminder to users who haven't parked today 
        if not parked_today: 
        # if True:  # For testing - send to all users
            subject = "Daily Parking Reminder"

            body = f"""
                <h3>Hello {u.name or "User"},</h3>
                <p>This is your daily parking reminder from the Parking App.</p>
                <p>We noticed you haven’t parked with us today. If you need a parking spot, you can book or park directly from the app.</p>
                <p>Have a great day! 🚗</p>

            """        

            send_email(u.email, subject, body)
            print("Reminder sent to:", u.email)
        else:
            print(f"User {u.email} already parked today, skipping reminder")



@shared_task(ignore_result=True)
def monthly_email_reminder():
    
    users = User.query.all()
    for u in users:
        # Skip admins
        if any(r.name == "admin" for r in u.roles):
            continue

        no_of_spots_booked = Transaction.query.filter(
            Transaction.user_id == u.id,
        ).count()

        amount_spent = sum((t.cost or 0) for t in Transaction.query.filter(Transaction.user_id == u.id,).all()) 

        most_visited_lot = None
        lot_counts = {}
        transactions = Transaction.query.filter(
            Transaction.user_id == u.id,
        ).all()
        for t in transactions:
            lot_counts[t.lot_id] = lot_counts.get(t.lot_id, 0) + 1
        if lot_counts:
            most_visited_lot_id = max(lot_counts, key=lot_counts.get)
            most_visited_lot = ParkingLot.query.get(most_visited_lot_id)


        subject = "Monthly Parking Summary"
        body = f"""
            <h3>Hello {u.name or "User"},</h3>
            <p>Here is your parking summary for the month:</p>
            <ul>
                <li>Total Spots Booked: {no_of_spots_booked}</li>
                <li>Most Visited Parking Lot: {most_visited_lot.lot_name if most_visited_lot else "N/A"}</li>
                <li>Total Amount Spent: ${amount_spent:.2f}</li>
            </ul>
            <p>Thank you for using our Parking App!</p>
        """

    
        send_email(u.email, subject, body)
        print("Reminder sent to:", u.email)