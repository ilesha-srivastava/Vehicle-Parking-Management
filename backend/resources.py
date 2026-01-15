from flask_restful import Api, Resource, reqparse
from flask_security import auth_required, roles_required, current_user
from flask import request, send_file, current_app as app
from backend.models import db, ParkingLot, ParkingSpot, Transaction, Vehicle, User
from datetime import datetime
from sqlalchemy import func

# Initialize REST API with /api prefix
api = Api(prefix='/api')
# Cache object for optimizing frequently accessed database queries
cache = app.cache


# ----------------------------- Admin Dashboard API -----------------------------------

class AdminDashboardAPI(Resource):
    @auth_required('token')
    @roles_required('admin')
    def get(self):
        '''get method to fetch admin dashboard data'''
        try:
            total_parking_lots = ParkingLot.query.count()
            total_spots = ParkingSpot.query.count()
            available_spots = ParkingSpot.query.filter_by(is_occupied=False).count()
            occupied_spots = ParkingSpot.query.filter_by(is_occupied=True).count()
            
            # Calculate total revenue earned from completed parking sessions
            # Only count transactions where user has already left (leave_time is not NULL)
            revenue_earned = sum(t.cost for t in Transaction.query.filter(Transaction.leave_time != None).all())
                
            # Example placeholder logic for daily revenue
            daily_revenue = occupied_spots * 50  

            parking_lots = [
                {
                    'id': lot.id,
                    'location_name': lot.lot_name,
                    'address': lot.lot_location,
                    'pincode': lot.pincode,
                    'price': lot.hourly_rate,
                    'number_of_spots': lot.total_spots,
                    'available_spots': ParkingSpot.query.filter_by(lot_id=lot.id, is_occupied=False).count(),
                }
                for lot in ParkingLot.query.all()
            ]

            return {
                'total_parking_lots': total_parking_lots,
                'total_spots': total_spots,
                'available_spots': available_spots,
                'occupied_spots': occupied_spots,
                'revenue': revenue_earned,
                'parking_lots': parking_lots

            }, 200

        except Exception as e:
            print("error in admindashboardapi: ", str(e))
            return {"message": "Something went wrong", "error": str(e)}, 500


# ----------------------------- User Dashboard API -----------------------------------
class UserDashboard(Resource):
    @auth_required('token')
    @cache.cached(timeout=30, query_string=True)  # expires every 30 sec, queries vary by parameters
    def get(self, email):
        '''
        Get user-specific dashboard data.
        Shows parking lots, spending history, and active parking.
        '''
        try:
            # Ensure the user can only access their own dashboard
            user_id = GetUserIdByEmail(email)
            # print("user_id: ", user_id)
            # print("current_user.id: ", current_user.id)
            from backend.models import ParkingLot, ParkingSpot, Transaction, Vehicle

            if user_id != current_user.id:
                return {'message': 'Unauthorized'}, 403

            # Get user's full name from database
            userName = current_user.name
            parking_lots = []
            
            # Fetch all available parking lots with availability status
            lots = ParkingLot.query.all()
            for lot in lots:
                available = ParkingSpot.query.filter_by(lot_id=lot.id, is_occupied=False).count()

                parking_lots.append({
                    'id': lot.id,
                    'lot_name': lot.lot_name,
                    'address': lot.lot_location,
                    'pincode': lot.pincode,
                    'hourly_rate': lot.hourly_rate,
                    'total_spots': lot.total_spots,
                    'available_spots': available
                })

            # Active parking detailes
            total_spent = 0
            transactions = Transaction.query.filter_by(user_id=user_id).all()
            for t in transactions:
                if t.cost:
                    total_spent += t.cost

            active = Transaction.query.filter_by(user_id=user_id, leave_time=None).first()

            active_data = []
            if active:
                active_data.append({
                    "lot_name": active.lot.lot_name,  # Name of lot where parked
                    "spot_number": active.spot.spot_number,  # Specific spot (A1, B5, etc)
                    "vehicle_number": active.vehicle.plate_number,  # License plate
                    "park_time": active.park_time.isoformat(),  # When parking started
                    "rate": active.lot.hourly_rate  # Hourly rate for this lot
                })

            # Return user dashboard data
            return {
                "parking_lots": parking_lots,  # All available lots
                "totalLots": len(parking_lots),  # Number of lots
                "totalSpots": sum(l.total_spots for l in lots),  # Total spaces
                "availableSpots": ParkingSpot.query.filter_by(is_occupied=False).count(),  # Free spaces
                "active_parking": active_data,  # Current parking session
                "userName": userName,  # User's name
                "total_spent": total_spent  # Amount spent on parking
            }, 200


        except Exception as e:
            print("dashboard error: ", str(e))
            return {"message": "Dashboard error", "error": str(e)}, 500


# ----------------------------- User Vehicles API -----------------------------------
class UserVehicles(Resource):
    @auth_required('token')
    def get(self, email):
        '''get method to fetch user vehicles'''

        # get user ID from email
        user_id = GetUserIdByEmail(email)
        if user_id != current_user.id:
            return {'message': 'Unauthorized'}, 403

        # Fetch all vehicles registered by the  user
        vehicles = Vehicle.query.filter_by(user_id=user_id).all()
        data = [
            {
                "id": v.id,
                "plate_number": v.plate_number,
                "model": v.model,
                "color": v.color,
                "created_at": v.created_at.strftime("%Y-%m-%d %H:%M:%S")
            }
            for v in vehicles
        ]
        return data, 200
    
    @auth_required('token')
    def put(self, vehicle_id):
        '''put method to update a user vehicle'''

        try:
            data = request.get_json()
            plate = data.get("plate_number")
            model = data.get("model")
            color = data.get("color")

            vehicle = Vehicle.query.filter_by(id=vehicle_id, user_id=current_user.id).first()
            
            # if vehicle not found
            if not vehicle:
                return {"message": "Vehicle not found"}, 404

            # update vehicle details
            if plate:
                vehicle.plate_number = plate
            if model is not None:
                vehicle.model = model
            if color is not None:
                vehicle.color = color

            db.session.commit()
            return {"message": "Vehicle updated successfully"}, 200

        except Exception as e:
            print("Error updating vehicle:", e)
            return {"message": "Failed to update vehicle", "error": str(e)}, 500
    

    @auth_required('token')
    def post(self):
        '''post method to add a new vehicle for user'''

        try:
            data = request.get_json()
            plate = data.get("plate_number")
            model = data.get("model")
            color = data.get("color")


            if not plate:
                return {"message": "Plate number is required"}, 400

            # checking if the vehicle already exists for the user
            existing = Vehicle.query.filter_by(user_id=current_user.id, plate_number=plate).first()
            if existing:
                return {"message": "This vehicle already exists."}, 409

            new_vehicle = Vehicle(
                user_id=current_user.id,
                plate_number=plate,
                model=model,
                color=color
            )

            # Add new vehicle to the database
            db.session.add(new_vehicle)
            db.session.commit()
            return {"message": "Vehicle added successfully"}, 201

        except Exception as e:
            print("Error adding vehicle. ", str(e))
            return {"message": "Failed to add vehicle", "error": str(e)}, 500

    @auth_required('token')
    def delete(self, vehicle_id):
        '''delete method to remove a user vehicle'''

        try:
            # Check if vehicle already exists and belongs to current user
            vehicle = Vehicle.query.filter_by(id=vehicle_id, user_id=current_user.id).first()
            if not vehicle:
                return {"message": "Vehicle not found"}, 404

            # Check if vehicle is linked to any parking history
            linked = Transaction.query.filter_by(vehicle_id=vehicle_id).first()
            if linked:
                return {"message": "Cannot delete vehicle — It is a parking history"}, 400

            # Delete vehicle from database
            db.session.delete(vehicle)
            db.session.commit()
            return {"message": "Vehicle deleted successfully"}, 200

        except Exception as e:
            print("Error deleting vehicle:", e)
            return {"message": "Failed to delete vehicle", "error": str(e)}, 500

# ----------------------------- User Current Parking API -----------------------------------
class UserCurrentParking(Resource):
    @auth_required('token')
    def get(self):
        '''get method to fetch user current parking'''

        try:
            user_id = current_user.id

            active_transactions = Transaction.query.filter_by(
                user_id=user_id, 
                leave_time=None
            ).all()

            data = []
            for t in active_transactions:
                # finding the current cost based on running hours i.e active hours
                parking_hours = (datetime.utcnow() - t.park_time).total_seconds() / 3600
                current_cost = round(parking_hours * t.lot.hourly_rate, 2)

                data.append({
                    "transaction_id": t.id,
                    "lot_name": t.lot.lot_name,
                    "spot_number": t.spot.spot_number,
                    "vehicle_number": t.vehicle.plate_number,
                    "park_time": t.park_time.isoformat(),
                    "hourly_rate": t.lot.hourly_rate,
                    "current_cost": current_cost
                })

            return data, 200

        except Exception as e:
            print("Error:", e)
            return {"message": "Failed to fetch current parking", "error": str(e)}, 500


# ----------------------------- User End Parking API -----------------------------------
class UserEndParking(Resource):
    @auth_required('token')
    def post(self):
        '''post method to end user parking'''

        try:
            data = request.get_json()
            transaction_id = data.get("transaction_id")

            # Fetch the transaction for the current user
            t = Transaction.query.filter_by(id=transaction_id, user_id=current_user.id).first()

            if not t:
                return {"message": "Transaction not found"}, 404

            # update leave time
            t.leave_time = datetime.utcnow()

            # Calculate duration in hours
            duration_hrs = (t.leave_time - t.park_time).total_seconds() / 3600
            t.duration = round(duration_hrs, 2)

            # Calculate cost
            t.cost = round(t.duration * t.lot.hourly_rate, 2)

            # Mark spot free
            t.spot.is_occupied = False
            t.spot.occupied_by = None

            db.session.commit()

            return {
                "message": "Parking ended successfully",
                "total_cost": t.cost,
                "duration": t.duration,
                "leave_time": t.leave_time.isoformat(),
                "payment_required": True     # for integrating payment API later
            }, 200

        except Exception as e:
            print("Error:", e)
            return {"message": "Failed to end parking", "error": str(e)}, 500
 

# ----------------------------- User Parking History API -----------------------------------
class UserParkingHistory(Resource):
    @auth_required('token')
    @cache.cached(timeout=60)
    def get(self):
        '''get method to fetch user parking history'''

        try:
            user_id = current_user.id

            # Fetch all completed parking transactions for the user
            history = Transaction.query.filter(
                Transaction.user_id == user_id,
                Transaction.leave_time != None
            ).order_by(Transaction.leave_time.desc()).all()

            data = []
            for t in history:
                data.append({
                    "id": t.id,
                    "lot": t.lot.lot_name,
                    "spot": t.spot.spot_number,
                    "vehicle": t.vehicle.plate_number,
                    "park_time": t.park_time.isoformat(),
                    "leave_time": t.leave_time.isoformat(),
                    "duration": t.duration,
                    "cost": t.cost
                })

            return data, 200
        except Exception as e:
            print("Error:", e)
            return {"message": "Failed to fetch parking history"}, 500
  

# ----------------------------- Parking Lot Resource API -----------------------------------
lot_parser = reqparse.RequestParser()
lot_parser.add_argument('location_name', type=str, required=True, help="Location name is required")
lot_parser.add_argument('address', type=str, required=True, help="Address is required")
lot_parser.add_argument('pincode', type=str, required=True, help="Pincode is required")
lot_parser.add_argument('price', type=float, required=True, help="Price per hour is required")
lot_parser.add_argument('number_of_spots', type=int, required=True, help="Number of spots is required")

class ParkingLotResource(Resource):
    @auth_required('token')
    @roles_required('admin')
    def get(self, lot_id=None):
        '''get method to fetch parking lot information'''

        try:
        # fetch all lots if no lot_id provided
            if lot_id is None:
                lots = ParkingLot.query.all()
                all_lots_data = []

                for lot in lots:
                    available_spots = ParkingSpot.query.filter_by(lot_id=lot.id, is_occupied=False).count()

                    lot_info = {
                        "id": lot.id,
                        "lot_name": lot.lot_name,
                        "lot_location": lot.lot_location,
                        "pincode": lot.pincode,
                        "hourly_rate": lot.hourly_rate,
                        "total_spots": lot.total_spots,
                        "available_spots": available_spots,
                    }

                    all_lots_data.append(lot_info)

                return all_lots_data, 200

            # Fetch specific lot details i.e. lot_id provided
            lot = ParkingLot.query.get(lot_id)
            if not lot:
                return {"message": "Parking lot not found"}, 404

            total_capacity = lot.total_spots
            available_spots = ParkingSpot.query.filter_by(lot_id=lot.id, is_occupied=False).count()

            # Fetch all spots for this lot
            all_spots = ParkingSpot.query.filter_by(lot_id=lot.id).all()
            spot_data_list = []

            
            for spot in all_spots:             
                # fetching an active transaction (if the spot is occupied)
                transaction = Transaction.query.filter_by(
                    spot_id=spot.id,
                    leave_time=None
                ).first()                

                # spot is occupied or available
                if spot.is_occupied and transaction:
                    status = "O"      # Occupied
                else:
                    status = "A"      # Available

                spot_info = {
                    "id": spot.id,
                    "name": f"Spot {spot.spot_number}",
                    "status": status,
                }

                if transaction:
                    # calculating current cost based on active parking hours
                    parking_hours = (datetime.utcnow() - transaction.park_time).total_seconds() / 3600
                    current_cost = round(parking_hours * transaction.lot.hourly_rate, 2)

                    spot_info.update({
                        "vehicle_number": transaction.vehicle.plate_number if transaction.vehicle else "N/A",
                        "driver": transaction.user.email,
                        "contact": transaction.user.phone_number,
                        "check_in": transaction.park_time.strftime("%Y-%m-%d %H:%M"),
                        "charge": current_cost,  
                    })

                spot_data_list.append(spot_info)

            lot_data = {
                "parkingLotName": lot.lot_name,
                "parkingLotAddress": lot.lot_location,
                "parkingRate": lot.hourly_rate,
                "totalCapacity": total_capacity,
                "availablespots": available_spots,
                "availablePercentage": (available_spots / total_capacity * 100) if total_capacity else 0,
                "parkingSpots": spot_data_list,
            }
            # print(lot_data)
            return lot_data, 200

        except Exception as e:
            print("Error in ParkingLotResource GET:", str(e))
            return {"message": "Error fetching lot details", "error": str(e)}, 500



    @auth_required('token')
    @roles_required('admin')
    def post(self):
        '''post method to create a new parking lot'''

        try:
            args = lot_parser.parse_args()
            # print(args)
            lot = ParkingLot(
                lot_name=args['location_name'],
                lot_location=args['address'],
                pincode=args['pincode'],
                hourly_rate=args['price'],
                total_spots=args['number_of_spots'],
                available_spots=args['number_of_spots']
            )
            # print(lot)
            db.session.add(lot)
            db.session.commit()

            # Automatically create parking spots
            for i in range(1, args['number_of_spots'] + 1):
                db.session.add(ParkingSpot(lot_id=lot.id, spot_number=str(i), is_occupied=False))
            db.session.commit()

            return {'message': 'Parking lot created successfully', 'id': lot.id}, 201
        
        except Exception as e:
            db.session.rollback()
            print("Error:", str(e))

    @auth_required('token')
    @roles_required('admin')
    def put(self, lot_id):
        '''put method to update parking lot information'''
        
        try:
            args = lot_parser.parse_args()
            # print(args)
            lot = ParkingLot.query.get(lot_id)
            if not lot:
                return {'message': 'Lot not found'}, 404
            
            old_no_of_spots = lot.total_spots
            new_no_of_spots = args['number_of_spots']

            lot.lot_name = args['location_name']
            lot.lot_location = args['address']
            lot.pincode = args['pincode']
            lot.hourly_rate = args['price']
            lot.total_spots = args['number_of_spots']
            db.session.commit()

            # Adjust parking spots if number_of_spots changed
            if old_no_of_spots < new_no_of_spots:
                # Add new spots
                for i in range(old_no_of_spots + 1, new_no_of_spots + 1):
                    db.session.add(ParkingSpot(lot_id=lot.id, spot_number=str(i), is_occupied=False))
                db.session.commit()

            elif old_no_of_spots > new_no_of_spots:
                # Remove excess spots only if they are available
                # Get all unoccupied spots and filter those 
                all_unoccupied = ParkingSpot.query.filter_by(
                    lot_id=lot.id, is_occupied=False
                ).all()

                # Delete only unoccupied spots with spot_number > new_no_of_spots
                for spot in all_unoccupied:
                    if int(spot.spot_number) > new_no_of_spots:
                        db.session.delete(spot)

                db.session.commit()
            
            # Recalculating available_spots after any changes
            available_spots = ParkingSpot.query.filter_by(lot_id=lot.id, is_occupied=False).count()
            lot.available_spots = available_spots
            db.session.commit()
            
            return {'message': 'Parking lot updated successfully'}, 200

        except Exception as e:
            db.session.rollback()
            print("Error:", str(e))
            return {'message': 'Parking lot updated successfully'}, 200
        
    
    @auth_required('token')
    @roles_required('admin')
    def delete(self, lot_id):
        '''delete method to remove a parking lot'''

        try:
            lot = ParkingLot.query.get(lot_id)
            if not lot:
                return {'message': 'Lot not found'}, 404

            # Delete all spots only if available
            for spot in lot.spots:
                if spot.is_occupied == True:
                    return {'message': 'Cannot delete lot. Some spots are occupied.'}, 400

            for spot in lot.spots:
                db.session.delete(spot)

            db.session.delete(lot)
            db.session.commit()
            return {'message': 'Parking lot deleted successfully'}, 200

        except Exception as e:
            db.session.rollback()
            # print("Error:", str(e))
            return {'message': 'Error deleting parking lot'}, 500


# ----------------------------- Allocate Parking API -----------------------------------
class AllocateParking(Resource):
    @auth_required('token')
    def post(self):
        '''post method to allocate parking spot to user'''
        data = request.get_json()

        lot_id = data.get("lot_id")
        vehicle_id = data.get("vehicle_id")

        if not lot_id or not vehicle_id:
            return {"message": "Missing lot_id or vehicle_id"}, 400

        vehicle = Vehicle.query.get(vehicle_id)
        if not vehicle or vehicle.user_id != current_user.id:
            return {"message": "Invalid vehicle"}, 400

        # Find first available spot
        spot = ParkingSpot.query.filter_by(
            lot_id=lot_id, is_occupied=False
        ).first()

        if not spot:
            return {"message": "No available spots in this lot"}, 404

        # Allocate spot to the user
        spot.is_occupied = True
        spot.occupied_by = current_user.id

        txn = Transaction(
            user_id=current_user.id,
            vehicle_id=vehicle_id,
            lot_id=lot_id,
            spot_id=spot.id,
            park_time=datetime.utcnow()
        )

        db.session.add(txn)
        db.session.commit()
        return {"message": "Parking successful", "spot_number": spot.spot_number}, 200


# ----------------------------- User Management API -----------------------------------
class UserManagementAPI(Resource):
    @auth_required('token')
    @roles_required('admin')
    def get(self):
        '''get method to fetch all users - used for admin view'''

        users = User.query.all()
        data = []

        for u in users:
            # vehicle list for each user
            vehicles = []
            for v in u.vehicles:

                # Check if this vehicle is currently parked
                active_parking = Transaction.query.filter_by(
                    vehicle_id=v.id, leave_time=None
                ).first()

                vehicle_status = "Parked" if active_parking else "Not Parked"

                vehicles.append({
                    "id": v.id,
                    "plate_number": v.plate_number,
                    "model": v.model or "N/A",
                    "color": v.color or "N/A",
                    "status": vehicle_status,
                })

            data.append({
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "role": "admin" if any(r.name == "admin" for r in u.roles) else "user",
                "vehicle_count": len(vehicles),
                "vehicles": vehicles,
                "created_at": u.created_at.strftime("%Y-%m-%d") if u.created_at else None,
            })

        return data, 200



# -------------------- Admin Dashboard Chart API : Parkings per Lot ----------------------------
class AdminLotChartAPI(Resource): 
    @auth_required('token')
    @roles_required('admin')
    def get(self):
        '''get method to fetch admin lot chart data'''
        try:
            # SQL QUERY :- SELECT ParkingLot.lot_name, COUNT(Transaction.id) AS total_sessions, SUM(Transaction.cost) AS total_revenue
            # FROM ParkingLot
            # LEFT JOIN Transaction ON Transaction.lot_id = ParkingLot.id
            # GROUP BY ParkingLot.id;

            # coalesce is used to handle null values for sum, if null then return 0
            rows = (
                db.session.query(
                    ParkingLot.lot_name.label("lot_name"),
                    func.count(Transaction.id).label("total_sessions"),
                    func.coalesce(func.sum(Transaction.cost), 0).label("total_revenue"),
                )
                .outerjoin(Transaction, Transaction.lot_id == ParkingLot.id)
                .group_by(ParkingLot.id)
                .all()
            )

            data = [
                {
                    "lot_name": r.lot_name,
                    "total_sessions": int(r.total_sessions or 0),
                    "total_revenue": float(r.total_revenue or 0),
                }
                for r in rows
            ]

            return data, 200

        except Exception as e:
            print("Error in AdminLotChartAPI:", e)
            return {"message": "Failed to fetch chart data", "error": str(e)}, 500


# -------------------- User Dashboard Chart API - Monthly Spending ----------------------------
class UserMonthlySpendingChartAPI(Resource):
    @auth_required('token')
    def get(self, email):
        '''get method to fetch user monthly spending chart data'''

        try:
            user_id = GetUserIdByEmail(email)
            if user_id != current_user.id:
                return {"message": "Unauthorized"}, 403

            # SQL QUERY :- SELECT strftime("%Y-%m", park_time) AS month, SUM(cost) AS total_spent
            # FROM Transaction
            # WHERE user_id = :user_id
            # GROUP BY month
            # ORDER BY month;
            month_expr = func.strftime("%Y-%m", Transaction.park_time)

            rows = (
                db.session.query(
                    month_expr.label("month"),
                    func.coalesce(func.sum(Transaction.cost), 0).label("total_spent"),
                )
                .filter(Transaction.user_id == user_id)
                .group_by("month")
                .order_by("month")
                .all()
            )

            data = [
                {
                    "month": r.month,  # e.g. "2025-11"
                    "total_spent": float(r.total_spent or 0),
                }
                for r in rows
            ]

            return data, 200

        except Exception as e:
            print("Error in UserMonthlySpendingChartAPI:", e)
            return {"message": "Failed to fetch chart data", "error": str(e)}, 500


# -------------------- HHelper Functions ---------------------------
def GetUserIdByEmail(email):
    ''' This function will be used to get user id from email '''

    from backend.models import User
    user = User.query.filter_by(email=email).first()
    if not user:
        return {"message": "User not found"}, 404
    return user.id if user else None


# -------------------------- Register all API resources ---------------------------
api.add_resource(AdminDashboardAPI, '/admin')

api.add_resource(
    ParkingLotResource, 
    '/admin/parking-lots', 
    '/admin/parking-lots/<int:lot_id>', 
    '/admin/parking-lots/delete/<int:lot_id>' )

api.add_resource(
    UserManagementAPI, 
    '/admin/users', 
    '/admin/users/<int:id>')

api.add_resource(UserDashboard, '/user/<string:email>/dashboard')

api.add_resource(
    UserVehicles, 
    '/user/<string:email>/vehicles',
    '/user/add-vehicle',
    '/user/update-vehicle/<int:vehicle_id>',
    '/user/vehicles/delete/<int:vehicle_id>')

api.add_resource(AllocateParking, "/user/parking/allocate")
api.add_resource(UserCurrentParking, "/user/current-parking")
api.add_resource(UserEndParking, "/user/end-parking")
api.add_resource(UserParkingHistory, "/user/parking-history")
api.add_resource(AdminLotChartAPI, "/admin/chart/lots")
api.add_resource(
    UserMonthlySpendingChartAPI,
    "/user/<string:email>/chart/monthly-spending",
)






