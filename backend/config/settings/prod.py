# Import all the default foundation settings from base.py
from .base import *

# CRITICAL: Turn DEBUG OFF in production so hackers can't see your raw code errors!
DEBUG = False

# You will eventually put your real website URL here once you buy a domain
# Example: ALLOWED_HOSTS = ['my-event-app.herokuapp.com', 'www.myeventapp.com']
ALLOWED_HOSTS = [] 

# Production CORS rules: Only allow your official public React website to talk to the backend
CORS_ALLOWED_ORIGINS = [
    # "https://www.your-real-frontend-website.com",
]

# (Later, you would also override your DATABASES slightly here to connect to a real PostgreSQL database 
# instead of the local SQLite development database).
