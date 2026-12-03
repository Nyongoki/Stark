from decimal import Decimal

from django.db.models import Sum
from rest_framework import serializers

from core.models import (
    Account,
    Budget,
    Category,
    ExternalDebt,
    Transaction,
    Transfer,
)


class AccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = ["id", "name", "balance", "user", "created_at", "updated_at"]
        read_only_fields = ["id", "user", "created_at", "updated_at"]


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "type", "user", "created_at", "updated_at"]
        read_only_fields = ["id", "user", "created_at", "updated_at"]


class TransactionSerializer(serializers.ModelSerializer):
    account = serializers.PrimaryKeyRelatedField(
        queryset=Account.objects.none(),
    )
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.none(),
    )
    funding_account = serializers.PrimaryKeyRelatedField(
        queryset=Account.objects.none(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    external_lender = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
        max_length=120,
        write_only=True,
    )
    funding_transfer = serializers.SerializerMethodField()
    external_debt = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = [
            "id",
            "amount",
            "date",
            "note",
            "account",
            "category",
            "funding_account",
            "external_lender",
            "funding_transfer",
            "external_debt",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "funding_transfer",
            "external_debt",
            "created_at",
            "updated_at",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            self.fields["account"].queryset = Account.objects.filter(
                user=request.user,
            )
            self.fields["category"].queryset = Category.objects.filter(
                user=request.user,
            )
            self.fields["funding_account"].queryset = Account.objects.filter(
                user=request.user,
            )

    def get_funding_transfer(self, instance):
        try:
            transfer = instance.funding_transfer
        except Transfer.DoesNotExist:
            return None
        return {
            "id": transfer.pk,
            "amount": str(transfer.amount),
            "source_account": transfer.source_account_id,
            "destination_account": transfer.destination_account_id,
        }

    def get_external_debt(self, instance):
        try:
            debt = instance.external_debt
        except ExternalDebt.DoesNotExist:
            return None
        return ExternalDebtSerializer(debt).data


class ExternalDebtSerializer(serializers.ModelSerializer):
    transaction = serializers.IntegerField(
        source="transaction_id",
        read_only=True,
    )
    account = serializers.IntegerField(
        source="transaction.account_id",
        read_only=True,
    )
    date = serializers.DateField(
        source="transaction.date",
        read_only=True,
    )

    class Meta:
        model = ExternalDebt
        fields = [
            "id",
            "lender",
            "amount",
            "transaction",
            "account",
            "date",
            "created_at",
        ]
        read_only_fields = fields


class TransferSerializer(serializers.ModelSerializer):
    source_account = serializers.PrimaryKeyRelatedField(
        queryset=Account.objects.none(),
    )
    destination_account = serializers.PrimaryKeyRelatedField(
        queryset=Account.objects.none(),
    )

    class Meta:
        model = Transfer
        fields = [
            "id",
            "amount",
            "date",
            "note",
            "source_account",
            "destination_account",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            accounts = Account.objects.filter(user=request.user)
            self.fields["source_account"].queryset = accounts
            self.fields["destination_account"].queryset = accounts


class BudgetSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.none(),
    )
    spent = serializers.SerializerMethodField()
    remaining = serializers.SerializerMethodField()
    percent_used = serializers.SerializerMethodField()

    class Meta:
        model = Budget
        fields = [
            "id",
            "month",
            "amount",
            "category",
            "spent",
            "remaining",
            "percent_used",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "spent",
            "remaining",
            "percent_used",
            "created_at",
            "updated_at",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            self.fields["category"].queryset = Category.objects.filter(
                user=request.user,
                type=Category.Type.EXPENSE,
            )

    def _get_spent(self, instance):
        if not hasattr(self, "_spent_cache"):
            self._spent_cache = {}
        if instance.pk not in self._spent_cache:
            year, month = (int(value) for value in instance.month.split("-"))
            total = Transaction.objects.filter(
                category_id=instance.category_id,
                category__user=self.context["request"].user,
                category__type=Category.Type.EXPENSE,
                date__year=year,
                date__month=month,
            ).aggregate(total=Sum("amount"))["total"]
            self._spent_cache[instance.pk] = total or Decimal("0.00")
        return self._spent_cache[instance.pk]

    def get_spent(self, instance):
        return self._get_spent(instance)

    def get_remaining(self, instance):
        return instance.amount - self._get_spent(instance)

    def get_percent_used(self, instance):
        return (
            self._get_spent(instance)
            * Decimal("100")
            / instance.amount
        ).quantize(Decimal("0.01"))
