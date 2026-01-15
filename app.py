from flask import Flask
from backend.config import LocalDevelopmentConfig  # Import configuration settings
from backend.models import db, User, datastore  # Import database and authentication
from flask_security import Security  # Import authentication/authorization system
from flask_caching import Cache  # Import caching system
from backend.celery.celery_factory import celery_init_app  # Import async task system
import flask_excel as excel  # Import Excel file handling


def create_app():
    """
    Create and configure the Flask application with all necessary components.
    This includes database, security, caching, and API setup.
    """
    
    app = Flask(__name__, template_folder = 'frontend', static_folder = 'frontend', static_url_path = '/static')
    
    app.config.from_object(LocalDevelopmentConfig)
    
    # Initialize SQLAlchemy database with the Flask app
    db.init_app(app)
    
    # Initialize caching system for faster response, used for things which are very frequetnly accessed
    cache = Cache(app)
    
    app.config['SECURITY_LOGIN_URL'] = '/login'
    app.config['SECURITY_UNAUTHORIZED_VIEW'] = None

    #Flask-Security setup : register_blueprint=False to avoid automatic blueprint registration
    app.security = Security(app, datastore, register_blueprint=False)
    
    app.app_context().push()
    app.cache = cache
    
    from backend.resources import api
    api.init_app(app)

    return app

# app instance
app = create_app()
celery_app = celery_init_app(app)

# excel initializaton for CSV file generation
excel.init_excel(app)


import backend.celery.celery_mail_schedule  # Import email scheduling tasks
import backend.create_initial_data  # Create initial data in the database
import backend.routes  # Import routes.py file


if __name__ == "__main__":
    app.run(debug=True)

