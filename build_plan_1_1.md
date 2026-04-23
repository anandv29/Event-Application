# Phase 1: Project Scaffolding, Models & CORS
**Goal:** Have both your Django server and React server running, connected, and communicating across origins (CORS).

This guide is designed for you to copy, paste, and understand every step of the process. Take your time!

---

## 🛠️ Part 1: Backend Setup (Django)

We will start by building the backend API engine. Open your terminal (Command Prompt or PowerShell) and ensure you are in the `Event-Application` directory.

### Step 1.1: Virtual Environment & Core Packages
First, we create an isolated environment for Python and install our tools.

**Run these commands one by one:**
```bash
# 1. Create a folder named 'backend' and move inside it
mkdir backend
cd backend

# 2. Create the virtual environment (we'll name it "venv")
python -m venv venv

# 3. Activate the virtual environment
# On Windows:
venv\Scripts\activate
# (On Mac/Linux, run: source venv/bin/activate)

# 4. Install the core building blocks
pip install django djangorestframework django-cors-headers djangorestframework-simplejwt python-dotenv pillow
```

### Step 1.2: Generate the Django Project
Now we tell Django to create the core configuration files.

**Run this command:**
```bash
django-admin startproject config .
```
*(Don't forget the **dot** at the end! It tells Django to build the files right here in the `backend` folder).*

### Step 1.3: Split the Settings
Professional apps split settings so development configurations don't accidentally leak into production.

1. Inside `backend/config/`, create a new folder named `settings`.
2. Move the `settings.py` file into the `settings` folder, and rename it to `base.py`.
3. Create two new files inside the `settings` folder: `dev.py` and `prod.py`.
4. Also, inside the `settings` folder, create an empty file named `__init__.py`.

Your layout should look like this:
```text
backend/
└── config/
    ├── __init__.py
    ├── asgi.py
    ├── urls.py
    ├── wsgi.py
    └── settings/
        ├── __init__.py
        ├── base.py
        ├── dev.py
        └── prod.py
```

### Step 1.4: Update Configurations
Now we need to tell Django about the new packages we installed and handle CORS security.

**1. Open `backend/config/settings/base.py`**
Since we moved this file into a folder, we have to fix the path. Change this line near the top:
```python
# Change this: BASE_DIR = Path(__file__).resolve().parent.parent
BASE_DIR = Path(__file__).resolve().parent.parent.parent
```

Scroll down to `INSTALLED_APPS` and add the new packages. It should look like this:
```python
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # Third-party apps
    'rest_framework',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
]
```

Scroll to `MIDDLEWARE`. **Crucial rule:** `CorsMiddleware` MUST be added as high as possible, preferably line 1 or 2!
```python
MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware', # ADD THIS AT THE TOP!
    'django.middleware.security.SecurityMiddleware',
    # ... everything else ...
]
```

At the very bottom of the file, add our custom CORS properties so our React app is allowed to fetch data:
```python
# Allow cookies to be sent across origins
CORS_ALLOW_CREDENTIALS = True

# Whitelist the local React server
import os
frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
CORS_ALLOWED_ORIGINS = [
    frontend_url,
]
```

**2. Open `backend/config/settings/dev.py`**
Paste this code. This tells Django to use `base.py` but run in development mode.
```python
from .base import *

DEBUG = True
ALLOWED_HOSTS = ['localhost', '127.0.0.1']
```

**3. Open `backend/manage.py`**
Tell Django where to look for settings. Change the environment variable near line 9:
```python
# Change config.settings to config.settings.dev
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.dev')
```
*(Do the exact same thing inside `backend/config/wsgi.py` and `backend/config/asgi.py`)*

### Step 1.5: Create the Apps
Let's build the domains! In your terminal (make sure your `venv` is still active):

```bash
# Make an apps folder to keep things tidy
mkdir apps
cd apps

# Generate the three core apps
django-admin startapp users
django-admin startapp events
django-admin startapp registrations

# Go back up to the main backend folder
cd ..
```

Open `backend/config/settings/base.py` again, and register your new apps at the bottom of `INSTALLED_APPS`:
```python
INSTALLED_APPS = [
    # ... existing apps ...
    'apps.users',
    'apps.events',
    'apps.registrations',
]
```

### Step 1.6: The Custom User Model
We need a custom user model for our Roles (Admin, Manager, Attendee).

Open `backend/apps/users/models.py`:
```python
from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    ROLE_CHOICES = (
        ('admin', 'Admin'),
        ('manager', 'Event Manager'),
        ('attendee', 'Attendee'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='attendee')

    def __str__(self):
        return self.username
```

Open `backend/config/settings/base.py` and scroll to the bottom. Add this line so Django uses your new user model:
```python
AUTH_USER_MODEL = 'users.CustomUser'
```

### Step 1.7: Migrate, Superuser, and the `/health/` Endpoint

Let's sync to the database! Run in the terminal:
```bash
python manage.py makemigrations
python manage.py migrate
```

Now create your admin account:
```bash
python manage.py createsuperuser
# (Follow the prompts for username, email, and password)
```

Finally, let's create a `.env` file and a tiny test API.

1. Open `backend/config/urls.py` and replace it with:
```python
from django.contrib import admin
from django.urls import path
from django.http import JsonResponse

# This is our test health endpoint!
def health_check(request):
    return JsonResponse({"status": "ok", "message": "Django Backend is live!"})

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/health/', health_check),
]
```

**Start the Backend Server!**
```bash
python manage.py runserver
```
Navigate to `http://127.0.0.1:8000/api/v1/health/` in your browser. You should see JSON saying `{"status": "ok"}`!

Keep this terminal running. We are done with the Backend for now!

---

## 🎨 Part 2: Frontend Setup (React/Vite)

Open a **new, separate terminal tab** while your Django server keeps humming in the background. Make sure you are in the main `Event-Application/` folder (NOT inside `backend/`).

### Step 2.1: Scaffolding Vite
Command to create the React app:
```bash
npm create vite@latest frontend -- --template react
```

Now let's move into it and install what we need:
```bash
cd frontend
npm install

# Install routing, HTTP fetching, and Bootstrap
npm install axios @tanstack/react-query react-router-dom bootstrap
```

### Step 2.2: Configure Environment & Axios Setup
1. Inside `frontend/`, create a new file named `.env` and paste:
```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

2. Inside `frontend/src/`, create a new folder named `api`.
3. Inside `api`, create a file named `axios.js`. We use this instead of raw `fetch` so we don't have to attach URLs over and over.
```javascript
import axios from 'axios';

const api = axios.create({
  // Pull from the .env file
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1',
  
  // CRITICAL FOR AUTH LATER: Allows Django cookies to cross over to React
  withCredentials: true, 
  
  headers: {
    'Content-Type': 'application/json',
  }
});

export default api;
```

### Step 2.3: Connecting the Wires in React
Now we will fetch data from Django and display it on our React UI.

Open `frontend/src/App.jsx` and replace *everything* with this:

```jsx
import { useEffect, useState } from 'react'
import api from './api/axios.js'
import './App.css'

function App() {
  const [healthData, setHealthData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    // When the component mounts, ask Django for data!
    const fetchHealth = async () => {
      try {
        const response = await api.get('/health/');
        setHealthData(response.data);
      } catch (err) {
        console.error("Fetch error:", err);
        setError(true);
      }
    };

    fetchHealth();
  }, []);

  return (
    <div className="App">
      <h1>Event Management System</h1>
      <div className="status-box">
        <h2>Backend Connection Status:</h2>
        
        {error ? (
          <p style={{color: 'red'}}>❌ Failed to connect to Django. Check CORS or server status.</p>
        ) : healthData ? (
          <div style={{color: 'green'}}>
            <p>✅ Connection Successful!</p>
            <p><strong>Django says:</strong> {healthData.message}</p>
          </div>
        ) : (
          <p>Loading...</p>
        )}
      </div>
    </div>
  )
}

export default App
```

### Step 2.4: Start the React Server!
Back in your frontend terminal, run:
```bash
npm run dev
```

It should give you a local link (usually `http://localhost:5173`). Click it!

---

## 🛑 Phase 1 Gate — Stop and Self-Review

You have reached the end of Phase 1! Do a self-check.

- [ ] Does my Django terminal show `python manage.py runserver` running without red crash errors?
- [ ] Does my Vite terminal show `npm run dev` running successfully?
- [ ] When I open `http://localhost:5173` in a browser, do I see *"✅ Connection Successful! Django says: Django Backend is live!"* ?
- [ ] Press `F12` in Chrome/Edge, click the **Console** tab. Do you see big red "CORS Blocked" errors? (If you matched the tutorial, you shouldn't!).
- [ ] Did you do a Git commit to save your progress? (`git add .`, `git commit -m "Phase 1 Complete: Frontend talks to Backend"`)

> [!CAUTION]
> If you are seeing errors or no success message, **DO NOT MOVE ON.** Cross-origin (CORS) errors or misconfigured paths are the death of decoupled apps. Trace your steps and solve them before moving to Phase 2. Good luck!
