"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenBlacklistView,
    TokenObtainPairView,
    TokenRefreshView,
)

from core.views import (
    AccountViewSet,
    BudgetViewSet,
    CategoryViewSet,
    ExternalDebtViewSet,
    TransactionViewSet,
    TransferViewSet,
)
from users.views import CurrentUserView, RegisterView

router = DefaultRouter()
router.register("accounts", AccountViewSet, basename="account")
router.register("categories", CategoryViewSet, basename="category")
router.register("transactions", TransactionViewSet, basename="transaction")
router.register("transfers", TransferViewSet, basename="transfer")
router.register("budgets", BudgetViewSet, basename="budget")
router.register("debts", ExternalDebtViewSet, basename="external-debt")

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/register/', RegisterView.as_view(), name='auth-register'),
    path('api/auth/token/', TokenObtainPairView.as_view(), name='token-obtain-pair'),
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path(
        'api/auth/token/blacklist/',
        TokenBlacklistView.as_view(),
        name='token-blacklist',
    ),
    path('api/auth/me/', CurrentUserView.as_view(), name='current-user'),
    path('api/', include(router.urls)),
    path('api-auth/', include('rest_framework.urls')),
]
