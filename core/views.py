from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from core.models import (
    Account,
    Budget,
    Category,
    ExternalDebt,
    Transaction,
    Transfer,
)
from core.serializers import (
    AccountSerializer,
    CategorySerializer,
    BudgetSerializer,
    ExternalDebtSerializer,
    TransactionSerializer,
    TransferSerializer,
)
from core.services import (
    create_transfer,
    create_transaction,
    delete_transfer,
    delete_transaction,
    update_transfer,
    update_transaction,
)


class AccountViewSet(ModelViewSet):
    serializer_class = AccountSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Account.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class CategoryViewSet(ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Category.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TransactionViewSet(ModelViewSet):
    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Transaction.objects.filter(
            account__user=self.request.user,
        ).select_related(
            "account",
            "category",
            "funding_transfer",
            "funding_transfer__source_account",
            "external_debt",
        )

    def perform_create(self, serializer):
        serializer.instance = create_transaction(
            self.request.user,
            serializer.validated_data,
        )

    def perform_update(self, serializer):
        serializer.instance = update_transaction(
            self.request.user,
            serializer.instance,
            serializer.validated_data,
        )

    def perform_destroy(self, instance):
        delete_transaction(self.request.user, instance)


class TransferViewSet(ModelViewSet):
    serializer_class = TransferSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Transfer.objects.filter(
            source_account__user=self.request.user,
            funding_transaction__isnull=True,
        ).select_related("source_account", "destination_account")

    def perform_create(self, serializer):
        serializer.instance = create_transfer(
            self.request.user,
            serializer.validated_data,
        )

    def perform_update(self, serializer):
        serializer.instance = update_transfer(
            self.request.user,
            serializer.instance,
            serializer.validated_data,
        )

    def perform_destroy(self, instance):
        delete_transfer(self.request.user, instance)


class BudgetViewSet(ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Budget.objects.filter(
            category__user=self.request.user,
        ).select_related("category")


class ExternalDebtViewSet(ReadOnlyModelViewSet):
    serializer_class = ExternalDebtSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ExternalDebt.objects.filter(
            transaction__account__user=self.request.user,
        ).select_related("transaction", "transaction__account")
