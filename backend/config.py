class Config():
    """Base configuration settings used by all environments."""
    
    DEBUG = False
    SQL_ALCHEMY_TRACK_MODIFICATIONS = False

class LocalDevelopmentConfig(Config):
    DEBUG = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///database.sqlite3'
    
    # bcrypt algorithm to encrypt passwords for secure hashing
    SECURITY_PASSWORD_HASH = 'bcrypt'
    
    # salt value is added to passwords before hashing to increase security
    SECURITY_PASSWORD_SALT = "somethingsecret"
    SECRET_KEY = "supersecretkey"
    SECURITY_TOKEN_AUTHENTICATION_HEADER  = 'Authentication-Token'
    WTF_CSRF_ENABLED = False
    CACHE_TYPE =  "RedisCache"
    CACHE_DEFAULT_TIMEOUT = 30
    
    # port number where Redis server is running default is 6379
    CACHE_REDIS_PORT = 6379


    



    