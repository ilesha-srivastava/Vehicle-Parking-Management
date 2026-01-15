
from flask import current_app as app, request, jsonify, render_template, send_file
from flask_security import auth_required, verify_password, hash_password, current_user
from backend.models import db, datastore, ParkingLot, ParkingSpot
from datetime import datetime
from backend.celery.tasks import create_csv  # Task for generating CSV files
from celery.result import AsyncResult  # For checking async task status

@app.get('/')
def home():
    """
    Serve the main home page.
    GET request returns the index.html page.
    """
    return render_template('index.html')

@app.get('/protected')
@auth_required()
def protected():
    """
    Example protected route that requires user authentication.
    Only logged-in users can access this.
    """
    return "<h1>This is a protected route!</h1>"


@app.route("/login", methods=['POST'])
def login():
    """
    User login endpoint.
    Takes email and password, verifies them, and returns an auth token.
    
    """
    
    data = request.get_json()
    
    email = data.get('email')
    password = data.get('password')
    
    # Check that both email and password are non empty
    if not email or not password:
        return jsonify({"message": "invalid input"}), 400

    # Find user in database by email
    user = datastore.find_user(email=email)
    if not user:
        return jsonify({"message": "user not found"}), 404
    
    # If user exists, check the password
    if verify_password(password, user.password):
        return jsonify({'token' : user.get_auth_token(), 'email' : user.email, 'role' : user.roles[0].name, 'id' : user.id}), 200

    # if password is incorrect this will be trigerred
    return jsonify({"message": "invalid password"}), 404


@app.route("/register", methods=['POST'])
def register():
    """
    User registration endpoint.
    Creates a new user account with email, password, and other detailes
    """
    
    data = request.get_json()
    
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    role = data.get('role', 'user')  # Default role is 'user', not 'admin'
    phone_number = data.get('phone')

    # Check that email and password are non empty
    if not email or not password:
        return jsonify({'message': 'Invalid inputs'}), 400
    
    if role not in ['user', 'admin']:
        return jsonify({'message': 'Invalid role'}), 400
    
    # user with this email already exists?
    user = datastore.find_user(email=email)
    if user:
        return jsonify({'message': 'User already exists'}), 400
    
    user_role = datastore.find_role(role)
    if not user_role:
        # If role doesn't exist, create it
        user_role = datastore.create_role(name=role)
    
    try:
        datastore.create_user(
            name=name,
            email=email,
            phone_number=phone_number,
            password=hash_password(password),  
            roles=[user_role], 
            created_at=datetime.utcnow(),  # Record creation time
            last_active_at=datetime.utcnow(),  
            active=True  
        )
        
        # commiting changes tto database
        db.session.commit()
        return jsonify({'message': 'User created'}), 200

    except Exception as e:
        # If anything goes wrong, undo the changes
        db.session.rollback()
        return jsonify({'message': f'Error creating user: {str(e)}'}), 400




@auth_required('token')
@app.get('/create-csv')
def createCSV():
    """
    this function is used to create csv file for the current user.  
    it triggers an asynchronous task to generate the CSV file and returns the task ID.

    """

    # Creating async task
    task = create_csv.delay(current_user.id)
    
    return {'task_id': task.id}, 200


@auth_required('token')
@app.get('/get-csv/<id>')
def getCSV(id):
    """
    this function is used to get the generated csv file for the current user.  
    it checks the status of the asynchronous task using the task ID which was created in 
    the prvious route.
    """

    # Check the status of the csv file
    result = AsyncResult(id)

    # If task is finished
    if result.ready():
        # Get the filename 
        filename = result.result
        
        return send_file(
            f'./backend/celery/user-downloads/{result.result}',
            as_attachment=True,  # Download instead of viewing
            download_name=filename,
        ), 200
    else:
        # if task is still running, file not ready yet
        return {'message': 'task not ready'}, 405



# # test route
# @app.get('/celery')
# def celery():
#     """
#     this function is used to test the celery setup by adding two numbers asynchronously.
#     """
#     task = add.delay(10, 20)  # Add two numbers in background
#     return {'task_id': task.id}, 200