from rest_framework.routers import DefaultRouter

from core.views import (
    AccountViewSet,
    CategoryViewSet,
    BudgetViewSet,
    TransactionViewSet,
    TransferViewSet,
)


router = DefaultRouter()
router.register("accounts", AccountViewSet, basename="account")
router.register("categories", CategoryViewSet, basename="category")
router.register("transactions", TransactionViewSet, basename="transaction")
router.register("transfers", TransferViewSet, basename="transfer")
router.register("budgets", BudgetViewSet, basename="budget")

urlpatterns = router.urls
