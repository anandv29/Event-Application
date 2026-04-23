# Phase 2: JWT Authentication, RBAC & OAuth
**Goal:** Users can register, login, and receive HttpOnly JWT cookies. Protected routes enforce roles.

---

## 🛠️ Part 1: Backend — JWT + RBAC

### Step 2.1: Install New Packages

Activate your virtual environment first, then run:
```bash
cd backend
myenv\Scripts\activate
pip install dj-rest-auth django-allauth
pip freeze > requirements.txt
```

---

### Step 2.2: Update `INSTALLED_APPS` in `base.py`

Open `backend/config/settings/base.py`. Update `INSTALLED_APPS`:

```python
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.sites',          # Required by allauth

    # Third-party
    'rest_framework',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'allauth',
    'allauth.account',
    'allauth.socialaccount',
    'allauth.socialaccount.providers.google',

    # Local apps
    'apps.users',
    'apps.events',
    'apps.registrations',
]

SITE_ID = 1  # Required by django-allauth
```

---

### Step 2.3: Configure JWT Settings in `base.py`

Add at the bottom of `base.py`:

```python
from datetime import timedelta

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'apps.users.authentication.CookieJWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=1),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# Cookie names and settings
AUTH_COOKIE = 'access_token'
AUTH_COOKIE_REFRESH = 'refresh_token'
AUTH_COOKIE_SECURE = False       # True in production (HTTPS)
AUTH_COOKIE_HTTP_ONLY = True     # JS cannot read the cookie
AUTH_COOKIE_SAMESITE = 'Lax'
AUTH_COOKIE_MAX_AGE = 60 * 15   # 15 minutes

AUTHENTICATION_BACKENDS = [
    'django.contrib.auth.backends.ModelBackend',
    'allauth.account.auth_backends.AuthenticationBackend',
]
SOCIALACCOUNT_PROVIDERS = {
    'google': {
        'SCOPE': ['profile', 'email'],
        'AUTH_PARAMS': {'access_type': 'online'},
    }
}
```

---

### Step 2.4: Create `authentication.py` — Custom Cookie Auth

Create `backend/apps/users/authentication.py`:

```python
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.conf import settings


class CookieJWTAuthentication(JWTAuthentication):
    """Reads JWT from HttpOnly cookie instead of Authorization header."""

    def authenticate(self, request):
        raw_token = request.COOKIES.get(settings.AUTH_COOKIE)
        if raw_token is None:
            return None
        validated_token = self.get_validated_token(raw_token)
        return self.get_user(validated_token), validated_token
```

---

### Step 2.5: Create `permissions.py`

Create `backend/apps/users/permissions.py`:

```python
from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated
                    and request.user.role == 'admin')


class IsManager(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated
                    and request.user.role == 'manager')


class IsAdminOrManager(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated
                    and request.user.role in ('admin', 'manager'))


class IsAttendee(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated
                    and request.user.role == 'attendee')
```

---

### Step 2.6: Create `serializers.py`

Create `backend/apps/users/serializers.py`:

```python
from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'role')
        extra_kwargs = {'role': {'required': False}}

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            role=validated_data.get('role', 'attendee'),
        )


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role')
```

---

### Step 2.7: Create `services.py`

Create `backend/apps/users/services.py`:

```python
from rest_framework_simplejwt.tokens import RefreshToken


def get_tokens_for_user(user):
    """Returns access + refresh JWT tokens for a user."""
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }
```

---

### Step 2.8: Create `views.py`

Replace `backend/apps/users/views.py`:

```python
from django.conf import settings
from django.contrib.auth import get_user_model, authenticate
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from .serializers import RegisterSerializer, UserSerializer
from .services import get_tokens_for_user

User = get_user_model()


def set_auth_cookies(response, access_token, refresh_token):
    response.set_cookie(
        key=settings.AUTH_COOKIE, value=access_token,
        max_age=settings.AUTH_COOKIE_MAX_AGE,
        secure=settings.AUTH_COOKIE_SECURE,
        httponly=settings.AUTH_COOKIE_HTTP_ONLY,
        samesite=settings.AUTH_COOKIE_SAMESITE,
    )
    response.set_cookie(
        key=settings.AUTH_COOKIE_REFRESH, value=refresh_token,
        max_age=60 * 60 * 24,
        secure=settings.AUTH_COOKIE_SECURE,
        httponly=settings.AUTH_COOKIE_HTTP_ONLY,
        samesite=settings.AUTH_COOKIE_SAMESITE,
    )
    return response


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            tokens = get_tokens_for_user(user)
            response = Response(UserSerializer(user).data, status=201)
            return set_auth_cookies(response, tokens['access'], tokens['refresh'])
        return Response(serializer.errors, status=400)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        user = authenticate(
            request,
            username=request.data.get('username'),
            password=request.data.get('password')
        )
        if user is None:
            return Response({'detail': 'Invalid credentials.'}, status=401)
        tokens = get_tokens_for_user(user)
        response = Response(UserSerializer(user).data, status=200)
        return set_auth_cookies(response, tokens['access'], tokens['refresh'])


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.AUTH_COOKIE_REFRESH)
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except TokenError:
                pass
        response = Response({'detail': 'Logged out.'}, status=200)
        response.delete_cookie(settings.AUTH_COOKIE)
        response.delete_cookie(settings.AUTH_COOKIE_REFRESH)
        return response


class RefreshTokenView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.AUTH_COOKIE_REFRESH)
        if not refresh_token:
            return Response({'detail': 'No refresh token.'}, status=401)
        try:
            refresh = RefreshToken(refresh_token)
            response = Response({'detail': 'Token refreshed.'}, status=200)
            return set_auth_cookies(response, str(refresh.access_token), str(refresh))
        except TokenError as e:
            return Response({'detail': str(e)}, status=401)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)
```

---

### Step 2.9: Wire Up URLs

Create `backend/apps/users/urls.py`:

```python
from django.urls import path
from .views import RegisterView, LoginView, LogoutView, RefreshTokenView, MeView

urlpatterns = [
    path('register/',      RegisterView.as_view(),     name='auth-register'),
    path('login/',         LoginView.as_view(),         name='auth-login'),
    path('logout/',        LogoutView.as_view(),        name='auth-logout'),
    path('token/refresh/', RefreshTokenView.as_view(),  name='auth-refresh'),
    path('me/',            MeView.as_view(),            name='auth-me'),
]
```

Update `backend/config/urls.py`:

```python
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def health_check(request):
    return JsonResponse({"status": "ok", "message": "Django Backend is live!"})


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/health/', health_check, name='health-check'),
    path('api/v1/auth/', include('apps.users.urls')),
]
```

---

### Step 2.10: Register Model in Admin

Open `backend/apps/users/admin.py`:

```python
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'role', 'is_staff')
    fieldsets = UserAdmin.fieldsets + (
        ('Role', {'fields': ('role',)}),
    )
```

### Step 2.11: Run Migrations

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

---

## 🎨 Part 2: Frontend — Auth Layer

### Step 2.12: Add Axios Interceptor

Update `frontend/src/api/axios.js`:

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        await api.post('/auth/token/refresh/');
        return api(originalRequest);
      } catch {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

### Step 2.13: Create `AuthContext.jsx`

Create `frontend/src/context/AuthContext.jsx`:

```jsx
import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/me/')
      .then(res => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (username, password) => {
    const res = await api.post('/auth/login/', { username, password });
    setUser(res.data);
    return res.data;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register/', formData);
    setUser(res.data);
    return res.data;
  };

  const logout = async () => {
    await api.post('/auth/logout/');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

---

### Step 2.14: Create Route Guards

Create `frontend/src/components/guards/ProtectedRoute.jsx`:

```jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
```

Create `frontend/src/components/guards/RoleGuard.jsx`:

```jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RoleGuard({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
```

---

### Step 2.15: Create Auth Forms

Create `frontend/src/features/auth/LoginForm.jsx`:

```jsx
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(form.username, form.password);
      navigate('/');
    } catch {
      setError('Invalid username or password.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Login</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <input name="username" placeholder="Username" value={form.username} onChange={handleChange} required />
      <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />
      <button type="submit">Login</button>
    </form>
  );
}
```

Create `frontend/src/features/auth/RegisterForm.jsx`:

```jsx
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function RegisterForm() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'attendee' });
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.username?.[0] || 'Registration failed.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Register</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <input name="username" placeholder="Username" value={form.username} onChange={handleChange} required />
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} />
      <input name="password" type="password" placeholder="Password (min 8 chars)" value={form.password} onChange={handleChange} required />
      <select name="role" value={form.role} onChange={handleChange}>
        <option value="attendee">Attendee</option>
        <option value="manager">Event Manager</option>
      </select>
      <button type="submit">Register</button>
    </form>
  );
}
```

---

### Step 2.16: Create Pages

Create `frontend/src/pages/LoginPage.jsx`:
```jsx
import LoginForm from '../features/auth/LoginForm';
export default function LoginPage() {
  return <div><LoginForm /></div>;
}
```

Create `frontend/src/pages/RegisterPage.jsx`:
```jsx
import RegisterForm from '../features/auth/RegisterForm';
export default function RegisterPage() {
  return <div><RegisterForm /></div>;
}
```

Create `frontend/src/pages/HomePage.jsx`:
```jsx
import { useAuth } from '../context/AuthContext';
export default function HomePage() {
  const { user, logout } = useAuth();
  return (
    <div>
      <h1>Welcome, {user?.username}!</h1>
      <p>Role: <strong>{user?.role}</strong></p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

---

### Step 2.17: Wire Up Routing in `main.jsx`

Replace `frontend/src/main.jsx`:

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/guards/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login"    element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={
            <ProtectedRoute><HomePage /></ProtectedRoute>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
```

---

## 🛑 Phase 2 Gate — Self-Review Checklist

- [ ] `POST /api/v1/auth/register/` → 201 + user JSON
- [ ] `POST /api/v1/auth/login/` → 200 + `Set-Cookie` headers in DevTools Network
- [ ] Cookie is **HttpOnly** — DevTools → Application → Cookies → `access_token`
- [ ] `GET /api/v1/auth/me/` → returns logged-in user (cookie sent automatically)
- [ ] `GET /api/v1/events/` with no cookie → **401 Unauthorized**
- [ ] `POST /api/v1/auth/logout/` → 200 + both cookies deleted
- [ ] `POST /api/v1/auth/token/refresh/` → new access cookie set
- [ ] Axios interceptor auto-refreshes token on 401
- [ ] `RoleGuard` redirects an attendee away from manager-only pages
- [ ] Login form works end-to-end in browser
- [ ] Git commit: `"Phase 2: JWT Auth + RBAC + Cookie Auth"`

> [!CAUTION]
> Do NOT proceed to Phase 3 if any checklist item fails.
> A broken auth layer corrupts every feature built on top of it.

> [!NOTE]
> Google OAuth requires a Google Cloud Console project with OAuth credentials.
> Add the Client ID + Secret to `.env` and configure a Social Application in Django Admin.
> This can be done independently after the rest of Phase 2 passes.
