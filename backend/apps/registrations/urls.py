from django.urls import path
from .views import (
    RegisterForEventView,
    MyRegistrationsView,
    CancelRegistrationView,
    EventRegistrationsView,
)

urlpatterns = [
    path('',                          RegisterForEventView.as_view(),    name='register-event'),
    path('mine/',                     MyRegistrationsView.as_view(),     name='my-registrations'),
    path('<int:pk>/cancel/',          CancelRegistrationView.as_view(),  name='cancel-registration'),
    path('event/<int:event_id>/',     EventRegistrationsView.as_view(),  name='event-registrations'),
]
