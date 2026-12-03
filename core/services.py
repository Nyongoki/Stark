from django.db import transaction as db_transaction
from rest_framework.exceptions import ValidationError

from core.models import Account, Category, ExternalDebt, Transaction, Transfer


def _transaction_effect(category, amount):
    if category.type == Category.Type.INCOME:
        return amount
    return -amount


def _get_locked_accounts(account_ids, user_id):
    account_ids = set(account_ids)
    accounts = Account.objects.select_for_update().filter(
        pk__in=account_ids,
        user_id=user_id,
    ).order_by("pk")
    accounts_by_id = {account.pk: account for account in accounts}
    if accounts_by_id.keys() != account_ids:
        raise ValidationError("One or more selected accounts are unavailable.")
    return accounts_by_id


def _save_accounts(accounts_by_id):
    for account in accounts_by_id.values():
        account.save(update_fields=["balance", "updated_at"])


def _lock_funding_transfer(transaction):
    try:
        return (
            Transfer.objects.select_for_update()
            .select_related("source_account", "destination_account")
            .get(funding_transaction=transaction)
        )
    except Transfer.DoesNotExist:
        return None


def _lock_external_debt(transaction):
    try:
        return ExternalDebt.objects.select_for_update().get(
            transaction=transaction,
        )
    except ExternalDebt.DoesNotExist:
        return None


def _reverse_funding_transfer(transfer, accounts_by_id):
    source = accounts_by_id[transfer.source_account_id]
    destination = accounts_by_id[transfer.destination_account_id]
    source.balance += transfer.amount
    destination.balance -= transfer.amount
    transfer.delete()


def _create_funding_transfer(transaction, source, destination, amount):
    transfer = Transfer(
        amount=amount,
        date=transaction.date,
        source_account=source,
        destination_account=destination,
        funding_transaction=transaction,
    )
    transfer.full_clean()
    transfer.save()
    source.balance -= amount
    destination.balance += amount


def _reverse_external_debt(debt, account):
    account.balance -= debt.amount
    debt.delete()


def _create_external_debt(transaction, lender, amount):
    debt = ExternalDebt(
        transaction=transaction,
        lender=lender,
        amount=amount,
    )
    debt.full_clean()
    debt.save()
    return debt


@db_transaction.atomic
def create_transaction(user, validated_data):
    data = validated_data.copy()
    selected_account = data.pop("account")
    selected_category = data.pop("category")
    selected_funding_account = data.pop("funding_account", None)
    external_lender = data.pop("external_lender", None)
    external_lender = external_lender.strip() if external_lender else None
    if selected_funding_account is not None and external_lender:
        raise ValidationError(
            {
                "funding_source": (
                    "Choose another account or an external lender, not both."
                )
            }
        )
    account_ids = [selected_account.pk]
    if selected_funding_account is not None:
        account_ids.append(selected_funding_account.pk)
    accounts = _get_locked_accounts(account_ids, user.pk)
    account = accounts[selected_account.pk]
    category = Category.objects.select_for_update().get(
        pk=selected_category.pk,
        user_id=user.pk,
    )
    amount = data["amount"]
    needs_funding = (
        category.type == Category.Type.EXPENSE
        and account.balance < amount
    )

    if category.type != Category.Type.EXPENSE:
        if selected_funding_account is not None:
            raise ValidationError(
                {
                    "funding_account": (
                        "A funding account is only for covering an expense "
                        "shortfall."
                    )
                }
            )
        if external_lender:
            raise ValidationError(
                {
                    "external_lender": (
                        "An external lender is only for covering an expense "
                        "shortfall."
                    )
                }
            )

    funding_source = None
    external_debt_lender = None
    shortfall = None
    if needs_funding:
        if selected_funding_account is None and external_lender is None:
            raise ValidationError(
                {
                    "funding_source": (
                        "Choose another account or enter an external lender "
                        "to cover the shortfall."
                    )
                }
            )
        shortfall = amount - account.balance
        if selected_funding_account is not None:
            if selected_funding_account.pk == account.pk:
                raise ValidationError(
                    {"funding_account": "Choose a different funding account."}
                )
            funding_source = accounts[selected_funding_account.pk]
            if funding_source.balance < shortfall:
                raise ValidationError(
                    {
                        "funding_account": (
                            "The funding account does not have enough funds "
                            "to cover the shortfall."
                        )
                    }
                )
        else:
            external_debt_lender = external_lender
    elif selected_funding_account is not None:
        raise ValidationError(
            {
                "funding_account": (
                    "A funding account is only needed when the expense "
                    "exceeds the account balance."
                )
            }
        )
    elif external_lender:
        raise ValidationError(
            {
                "external_lender": (
                    "An external lender is only needed when the expense "
                    "exceeds the account balance."
                )
            }
        )

    transaction = Transaction(
        account=account,
        category=category,
        **data,
    )
    transaction.full_clean()
    transaction.save()

    if funding_source is not None:
        _create_funding_transfer(
            transaction,
            funding_source,
            account,
            shortfall,
        )
    elif external_debt_lender is not None:
        _create_external_debt(
            transaction,
            external_debt_lender,
            shortfall,
        )
        account.balance += shortfall
    account.balance += _transaction_effect(category, amount)
    _save_accounts(accounts)
    return transaction


@db_transaction.atomic
def update_transaction(user, instance, validated_data):
    transaction = (
        Transaction.objects.select_for_update()
        .select_related("account", "category")
        .get(pk=instance.pk, account__user_id=user.pk)
    )
    old_funding_transfer = _lock_funding_transfer(transaction)
    old_external_debt = _lock_external_debt(transaction)
    if old_funding_transfer is not None and old_external_debt is not None:
        raise ValidationError(
            "A transaction cannot have both an internal transfer and external debt."
        )

    data = validated_data.copy()
    selected_account = data.pop("account", transaction.account)
    selected_category = data.pop("category", transaction.category)
    funding_account_provided = "funding_account" in data
    external_lender_provided = "external_lender" in data
    funding_source_provided = (
        funding_account_provided or external_lender_provided
    )
    selected_funding_account = data.pop("funding_account", None)
    external_lender = data.pop("external_lender", None)
    external_lender = external_lender.strip() if external_lender else None
    if (
        not funding_source_provided
        and old_funding_transfer is not None
        and selected_category.type == Category.Type.EXPENSE
        and old_funding_transfer.source_account_id != selected_account.pk
    ):
        selected_funding_account = old_funding_transfer.source_account
    if (
        not funding_source_provided
        and old_external_debt is not None
        and selected_category.type == Category.Type.EXPENSE
    ):
        external_lender = old_external_debt.lender

    if selected_funding_account is not None and external_lender:
        raise ValidationError(
            {
                "funding_source": (
                    "Choose another account or an external lender, not both."
                )
            }
        )

    account_ids = [
        transaction.account_id,
        selected_account.pk,
    ]
    if old_funding_transfer is not None:
        account_ids.extend(
            [
                old_funding_transfer.source_account_id,
                old_funding_transfer.destination_account_id,
            ]
        )
    if selected_funding_account is not None:
        account_ids.append(selected_funding_account.pk)
    accounts = _get_locked_accounts(
        account_ids,
        user.pk,
    )
    old_account = accounts[transaction.account_id]
    new_account = accounts[selected_account.pk]
    category = Category.objects.select_for_update().get(
        pk=selected_category.pk,
        user_id=user.pk,
    )

    if old_funding_transfer is not None:
        _reverse_funding_transfer(old_funding_transfer, accounts)
    if old_external_debt is not None:
        _reverse_external_debt(old_external_debt, old_account)

    old_effect = _transaction_effect(transaction.category, transaction.amount)
    old_account.balance -= old_effect

    new_amount = data.get("amount", transaction.amount)
    needs_funding = (
        category.type == Category.Type.EXPENSE
        and new_account.balance < new_amount
    )

    if category.type != Category.Type.EXPENSE:
        if selected_funding_account is not None:
            raise ValidationError(
                {
                    "funding_account": (
                        "A funding account is only for covering an expense "
                        "shortfall."
                    )
                }
            )
        if external_lender:
            raise ValidationError(
                {
                    "external_lender": (
                        "An external lender is only for covering an expense "
                        "shortfall."
                    )
                }
            )

    funding_source = None
    external_debt_lender = None
    shortfall = None
    if needs_funding:
        if selected_funding_account is None and external_lender is None:
            raise ValidationError(
                {
                    "funding_source": (
                        "Choose another account or enter an external lender "
                        "to cover the shortfall."
                    )
                }
            )
        shortfall = new_amount - new_account.balance
        if selected_funding_account is not None:
            if selected_funding_account.pk == new_account.pk:
                raise ValidationError(
                    {"funding_account": "Choose a different funding account."}
                )
            funding_source = accounts[selected_funding_account.pk]
            if funding_source.balance < shortfall:
                raise ValidationError(
                    {
                        "funding_account": (
                            "The funding account does not have enough funds "
                            "to cover the shortfall."
                        )
                    }
                )
        else:
            external_debt_lender = external_lender
    elif funding_account_provided and selected_funding_account is not None:
        raise ValidationError(
            {
                "funding_account": (
                    "A funding account is only needed when the expense "
                    "exceeds the account balance."
                )
            }
        )
    elif external_lender_provided and external_lender:
        raise ValidationError(
            {
                "external_lender": (
                    "An external lender is only needed when the expense "
                    "exceeds the account balance."
                )
            }
        )

    transaction.account = new_account
    transaction.category = category
    for field, value in data.items():
        setattr(transaction, field, value)
    transaction.full_clean()
    transaction.save()

    if funding_source is not None:
        _create_funding_transfer(
            transaction,
            funding_source,
            new_account,
            shortfall,
        )
    elif external_debt_lender is not None:
        _create_external_debt(
            transaction,
            external_debt_lender,
            shortfall,
        )
        new_account.balance += shortfall
    new_account.balance += _transaction_effect(category, new_amount)
    _save_accounts(accounts)
    transaction.refresh_from_db()
    return transaction


@db_transaction.atomic
def delete_transaction(user, instance):
    transaction = (
        Transaction.objects.select_for_update()
        .select_related("account", "category")
        .get(pk=instance.pk, account__user_id=user.pk)
    )
    funding_transfer = _lock_funding_transfer(transaction)
    external_debt = _lock_external_debt(transaction)
    if funding_transfer is not None and external_debt is not None:
        raise ValidationError(
            "A transaction cannot have both an internal transfer and external debt."
        )
    account_ids = [transaction.account_id]
    if funding_transfer is not None:
        account_ids.extend(
            [
                funding_transfer.source_account_id,
                funding_transfer.destination_account_id,
            ]
        )
    accounts = _get_locked_accounts(account_ids, user.pk)
    account = accounts[transaction.account_id]
    if funding_transfer is not None:
        _reverse_funding_transfer(funding_transfer, accounts)
    if external_debt is not None:
        _reverse_external_debt(external_debt, account)
    account.balance -= _transaction_effect(
        transaction.category,
        transaction.amount,
    )
    transaction.delete()
    _save_accounts(accounts)


@db_transaction.atomic
def create_transfer(user, validated_data):
    data = validated_data.copy()
    selected_source = data.pop("source_account")
    selected_destination = data.pop("destination_account")
    if selected_source.pk == selected_destination.pk:
        raise ValidationError(
            {"destination_account": "Choose a different destination account."}
        )

    accounts = _get_locked_accounts(
        [selected_source.pk, selected_destination.pk],
        user.pk,
    )
    source = accounts[selected_source.pk]
    destination = accounts[selected_destination.pk]
    amount = data["amount"]
    if source.balance < amount:
        raise ValidationError(
            {"amount": "The source account does not have enough funds."}
        )

    transfer = Transfer(
        source_account=source,
        destination_account=destination,
        **data,
    )
    transfer.full_clean()
    transfer.save()

    source.balance -= amount
    destination.balance += amount
    _save_accounts(accounts)
    return transfer


@db_transaction.atomic
def update_transfer(user, instance, validated_data):
    transfer = (
        Transfer.objects.select_for_update()
        .select_related("source_account", "destination_account")
        .get(
            pk=instance.pk,
            source_account__user_id=user.pk,
            funding_transaction__isnull=True,
        )
    )
    data = validated_data.copy()
    selected_source = data.pop("source_account", transfer.source_account)
    selected_destination = data.pop(
        "destination_account",
        transfer.destination_account,
    )
    if selected_source.pk == selected_destination.pk:
        raise ValidationError(
            {"destination_account": "Choose a different destination account."}
        )

    accounts = _get_locked_accounts(
        [
            transfer.source_account_id,
            transfer.destination_account_id,
            selected_source.pk,
            selected_destination.pk,
        ],
        user.pk,
    )
    old_source = accounts[transfer.source_account_id]
    old_destination = accounts[transfer.destination_account_id]
    new_source = accounts[selected_source.pk]
    new_destination = accounts[selected_destination.pk]

    old_source.balance += transfer.amount
    old_destination.balance -= transfer.amount

    new_amount = data.get("amount", transfer.amount)
    if new_source.balance < new_amount:
        raise ValidationError(
            {"amount": "The source account does not have enough funds."}
        )

    transfer.source_account = new_source
    transfer.destination_account = new_destination
    for field, value in data.items():
        setattr(transfer, field, value)
    transfer.full_clean()
    transfer.save()

    new_source.balance -= new_amount
    new_destination.balance += new_amount
    _save_accounts(accounts)
    return transfer


@db_transaction.atomic
def delete_transfer(user, instance):
    transfer = (
        Transfer.objects.select_for_update()
        .get(
            pk=instance.pk,
            source_account__user_id=user.pk,
            funding_transaction__isnull=True,
        )
    )
    accounts = _get_locked_accounts(
        [transfer.source_account_id, transfer.destination_account_id],
        user.pk,
    )
    source = accounts[transfer.source_account_id]
    destination = accounts[transfer.destination_account_id]
    source.balance += transfer.amount
    destination.balance -= transfer.amount
    transfer.delete()
    _save_accounts(accounts)
