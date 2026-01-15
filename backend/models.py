from flask_sqlalchemy import SQLAlchemy
from flask_security import UserMixin, RoleMixin, SQLAlchemyUserDatastore
from datetime import datetime
import uuid

# Creating database object 
db = SQLAlchemy()

# Association table for many-to-many relationship
class UserRoles(db.Model):
    __tablename__ = 'user_roles'
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    role_id = db.Column(db.Integer, db.ForeignKey('role.id'))

# --------------- Role Model ----------------------
class Role(db.Model, RoleMixin):
    __tablename__ = 'role'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String, unique=True, nullable=False)
    description = db.Column(db.String, nullable=False)

# ------------------- User Model ------------------------
class User(db.Model, UserMixin):
    __tablename__ = 'user'
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String, unique=True, nullable=False)
    password = db.Column(db.String, nullable=False)
    fs_uniquifier = db.Column(db.String, unique=True, nullable=False)
    phone_number = db.Column(db.String(15))
    notification_preference = db.Column(db.String(20), default="email")  # email/gchat/sms
    last_active_at = db.Column(db.DateTime, default=datetime.utcnow)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    active = db.Column(db.Boolean, default=True)    # (True = active, False = disabled)
    
    # roleof the user(admin or regular user)
    roles = db.relationship('Role', secondary='user_roles', backref='bearers')
    # vehicles of the user
    vehicles = db.relationship('Vehicle', backref='user', lazy=True, cascade='all, delete-orphan')
    # parkingi history of the user
    transactions = db.relationship('Transaction', backref='user', lazy=True)

# --------------------------- Parking Lot Model -----------------------------------
class ParkingLot(db.Model):
    __tablename__ = 'parking_lot'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    lot_name = db.Column(db.String(150), nullable=False)
    lot_location = db.Column(db.String(255), nullable=False)
    pincode = db.Column(db.String(10), nullable=False)
    total_spots = db.Column(db.Integer, nullable=False)
    available_spots = db.Column(db.Integer, nullable=False, default = 0)
    hourly_rate = db.Column(db.Float, nullable=False)

    # parking spots in the lot
    spots = db.relationship('ParkingSpot', backref='lot', lazy=True, cascade='all, delete-orphan')
    # Transaction history for this parking lot
    transactions = db.relationship('Transaction', backref='lot', lazy=True)

# --------------------------- Parking Spot Model -----------------------------------
class ParkingSpot(db.Model):
    __tablename__ = 'parking_spot'

    id = db.Column(db.Integer, primary_key=True)
    lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)
    spot_number = db.Column(db.String(10), nullable=False)
    is_occupied = db.Column(db.Boolean, default=False)          #occupied 1, available 0
    occupied_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)

    # parking history of the specific spot
    transactions = db.relationship('Transaction', backref='spot', lazy=True)

# --------------------------- Vehicle Model -----------------------------------
class Vehicle(db.Model):
    __tablename__ = 'vehicle'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    plate_number = db.Column(db.String(20), nullable=False)
    model = db.Column(db.String(50))
    color = db.Column(db.String(30))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # parking history of the specific vehicle
    transactions = db.relationship('Transaction', backref='vehicle', lazy=True)


# --------------------------- Transaction Model -----------------------------------
class Transaction(db.Model):
    __tablename__ = 'transaction'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)
    spot_id = db.Column(db.Integer, db.ForeignKey('parking_spot.id'), nullable=False)
    vehicle_id = db.Column(db.Integer, db.ForeignKey('vehicle.id'), nullable=False)
    park_time = db.Column(db.DateTime, default=datetime.utcnow)
    leave_time = db.Column(db.DateTime)
    duration = db.Column(db.Float)  # in hours
    cost = db.Column(db.Float)
    payment_mode = db.Column(db.String(20))



# connecting Flask-Security authentication system to User and Role models
# Flask-Security uses this to manage logins and authentication
datastore = SQLAlchemyUserDatastore(db, User, Role)