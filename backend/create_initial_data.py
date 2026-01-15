from flask import current_app as app
from backend.models import db, User, Role, ParkingLot, ParkingSpot
from flask_security import SQLAlchemyUserDatastore, hash_password

with app.app_context():
    db.create_all()  # Create database tables
    
    user_datastore : SQLAlchemyUserDatastore = app.security.datastore

    user_datastore.find_or_create_role(name='admin', description='superuser')
    user_datastore.find_or_create_role(name='user', description='regular user')

    if not user_datastore.find_user(email='admin@study.iitm'):
        user_datastore.create_user(
            name='Admin User',
            email='admin@study.iitm',
            # vehicle_number='ADMIN123',
            phone_number='9999999999',
            notification_preference='email',
            
            password=hash_password('pass'),
            roles=['admin']
        )

    # Delete this later - only for testing purposes.
    # Create normal user if not exists
    if not user_datastore.find_user(email='user1@study.iitm.ac.in'):
        user_datastore.create_user(
            name='User One',
            email='user1@study.iitm.ac.in',
            # vehicle_number='USER123',
            phone_number='8888888888',
            notification_preference='email',
            password=hash_password('pass'),
            roles=['user']
        )

    # db.session.query(ParkingSpot).delete()  
    # db.session.query(ParkingLot).delete()
    # db.session.commit()
    # # Create parking lots
    # lot1 = ParkingLot(lot_name='Campus Lot A', lot_location='ITM Campus Block A', pincode='390023', hourly_rate=20, total_spots=10)
    # lot2 = ParkingLot(lot_name='City Center Lot', lot_location='Central City', pincode='390005', hourly_rate=25, total_spots=15)
    # lot3 = ParkingLot(lot_name='IITM Research Park', lot_location='IITM Campus', pincode='390005', hourly_rate=25, total_spots=20)
    # db.session.add_all([lot1, lot2, lot3])
    # db.session.commit()  # Commit the changes to the database
    
    # # Create parking spots for each lot
    # spots = [
    #     ParkingSpot(lot_id=lot1.id, is_occupied=False),
    #     ParkingSpot(lot_id=lot1.id, is_occupied=True),
    #     ParkingSpot(lot_id=lot1.id, is_occupied=False),
    #     ParkingSpot(lot_id=lot1.id, is_occupied=True),
    #     ParkingSpot(lot_id=lot2.id, is_occupied=False),
    #     ParkingSpot(lot_id=lot2.id, is_occupied=True),
    #     ParkingSpot(lot_id=lot2.id, is_occupied=True),
    #     ParkingSpot(lot_id=lot3.id, is_occupied=False),
    #     ParkingSpot(lot_id=lot3.id, is_occupied=False),
    # ]
    # db.session.add_all(spots)  # Add all parking spots to the session
    # for lot in [lot1, lot2, lot3]:
    #     available_count = ParkingSpot.query.filter_by(lot_id=lot.id, is_occupied=False).count()
    #     lot.available_spots = available_count

    # db.session.commit()
    db.session.commit()  # Commit the changes to the database