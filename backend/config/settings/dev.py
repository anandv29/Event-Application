# Import all the default foundation settings from base.py
from .base import *

# CRITICAL: Keep DEBUG turned ON while developing so you can see error messages!
DEBUG = True

# Allow connections from your local computer
ALLOWED_HOSTS = ['localhost', '127.0.0.1']

# (Optional: If you eventually want to use SQLite just for local testing, 
# you could override the DATABASES setting here, but for now, 
# it inherits the default database from base.py perfectly).
