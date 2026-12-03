from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, RegexValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


CURRENCY_CODE = "KES"


class TimestampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Account(TimestampedModel):
    name = models.CharField(max_length=80)
    balance = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="accounts",
    )

    def __str__(self):
        return self.name


class Category(TimestampedModel):
    class Type(models.TextChoices):
        INCOME = "income", "Income"
        EXPENSE = "expense", "Expense"

    name = models.CharField(max_length=80)
    type = models.CharField(max_length=10, choices=Type.choices)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="categories",
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(type__in=["income", "expense"]),
                name="core_category_type_valid",
            ),
        ]

    def __str__(self):
        return f"{self.name} ({self.type})"


class Transaction(TimestampedModel):
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    date = models.DateField(default=timezone.localdate)
    note = models.CharField(max_length=255, blank=True)
    account = models.ForeignKey(
        Account,
        on_delete=models.CASCADE,
        related_name="transactions",
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="transactions",
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name="core_transaction_amount_positive",
            ),
        ]

    def clean(self):
        super().clean()
        if (
            self.account_id
            and self.category_id
            and self.account.user_id != self.category.user_id
        ):
            raise ValidationError(
                {"category": "The category must belong to the account owner."}
            )

    def __str__(self):
        return f"{self.category}: {self.amount}"


class ExternalDebt(TimestampedModel):
    transaction = models.OneToOneField(
        Transaction,
        on_delete=models.CASCADE,
        related_name="external_debt",
    )
    lender = models.CharField(max_length=120)
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name="core_external_debt_amount_positive",
            ),
        ]

    def clean(self):
        super().clean()
        if (
            self.transaction_id
            and self.transaction.category.type != Category.Type.EXPENSE
        ):
            raise ValidationError(
                {"transaction": "External debt can only fund an expense."}
            )

    def __str__(self):
        return f"{self.lender}: {self.amount}"


class Transfer(TimestampedModel):
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    date = models.DateField(default=timezone.localdate)
    note = models.CharField(max_length=255, blank=True)
    source_account = models.ForeignKey(
        Account,
        on_delete=models.CASCADE,
        related_name="outgoing_transfers",
    )
    destination_account = models.ForeignKey(
        Account,
        on_delete=models.CASCADE,
        related_name="incoming_transfers",
    )
    funding_transaction = models.OneToOneField(
        Transaction,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="funding_transfer",
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name="core_transfer_amount_positive",
            ),
            models.CheckConstraint(
                condition=~Q(source_account=F("destination_account")),
                name="core_transfer_accounts_different",
            ),
        ]

    def clean(self):
        super().clean()
        errors = {}

        if (
            self.source_account_id
            and self.destination_account_id
            and self.source_account.user_id != self.destination_account.user_id
        ):
            errors["destination_account"] = (
                "Both accounts must belong to the same user."
            )

        if self.funding_transaction_id:
            transaction = self.funding_transaction
            if transaction.category.type != Category.Type.EXPENSE:
                errors["funding_transaction"] = (
                    "A funding transfer must be linked to an expense."
                )
            if (
                self.destination_account_id
                and transaction.account_id != self.destination_account_id
            ):
                errors["funding_transaction"] = (
                    "The transfer destination must be the expense account."
                )
            if (
                self.source_account_id
                and self.destination_account_id
                and self.source_account.user_id != self.destination_account.user_id
            ):
                errors["funding_transaction"] = (
                    "The funding transfer and expense must belong to the same user."
                )

        if errors:
            raise ValidationError(errors)

    def __str__(self):
        return f"{self.source_account} to {self.destination_account}: {self.amount}"


class Budget(TimestampedModel):
    month = models.CharField(
        max_length=7,
        validators=[
            RegexValidator(
                regex=r"^\d{4}-(0[1-9]|1[0-2])$",
                message="Enter a month in YYYY-MM format.",
            )
        ],
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="budgets",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["category", "month"],
                name="core_budget_category_month_unique",
            ),
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name="core_budget_amount_positive",
            ),
        ]

    def clean(self):
        super().clean()
        if self.category_id and self.category.type != Category.Type.EXPENSE:
            raise ValidationError(
                {"category": "Budgets can only use expense categories."}
            )

    def __str__(self):
        return f"{self.category} ({self.month}): {self.amount}"
