from django.urls import path
from . import views

urlpatterns = [
    path('rules/<str:form_id>', views.get_rules),
    path('rules/<int:rule_id>/', views.update_rule),
    path('rules/', views.update_rule),
    path('rules/single/<int:rule_id>/', views.get_rule),
    path('person/', views.post_person),
]
