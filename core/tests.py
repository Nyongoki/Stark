from decimal import Decimal

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Account, Category, ExternalDebt, Transaction
from users.models import User


class TransactionAccountTypeTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            'person@example.test',
            'Secure!Rivermoss47#',
        )
        self.accounts = [
            Account.objects.create(
                user=self.user,
                name=f'Account {index}',
                balance=Decimal('1000.00'),
            )
            for index in range(2)
        ]
        self.categories = [
            Category.objects.create(
                user=self.user,
                name='Income',
                type=Category.Type.INCOME,
            ),
            Category.objects.create(
                user=self.user,
                name='Expense',
                type=Category.Type.EXPENSE,
            ),
        ]
        self.client.force_authenticate(user=self.user)

    def test_income_and_expenses_can_use_any_account(self):
        for account in self.accounts:
            for category in self.categories:
                response = self.client.post(
                    '/api/transactions/',
                    {
                        'amount': '10.00',
                        'account': account.pk,
                        'category': category.pk,
                    },
                    format='json',
                )
                self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.assertEqual(Transaction.objects.count(), 4)

    def test_funding_account_error_explains_it_is_for_expense_shortfalls(self):
        response = self.client.post(
            '/api/transactions/',
            {
                'amount': '10.00',
                'account': self.accounts[0].pk,
                'category': self.categories[0].pk,
                'funding_account': self.accounts[1].pk,
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            str(response.data['funding_account']),
            'A funding account is only for covering an expense shortfall.',
        )

    def test_expense_shortfall_requires_a_funding_choice(self):
        account = self.accounts[0]
        account.balance = Decimal('5.00')
        account.save(update_fields=['balance'])

        response = self.client.post(
            '/api/transactions/',
            {
                'amount': '10.00',
                'account': account.pk,
                'category': self.categories[1].pk,
                'note': 'The cost was more than the cash available.',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('funding_source', response.data)
        account.refresh_from_db()
        self.assertEqual(account.balance, Decimal('5.00'))
        self.assertFalse(Transaction.objects.exists())

    def test_external_lender_records_shortfall_and_increases_account_balance(self):
        account = self.accounts[0]
        account.balance = Decimal('5.00')
        account.save(update_fields=['balance'])

        response = self.client.post(
            '/api/transactions/',
            {
                'amount': '10.00',
                'account': account.pk,
                'category': self.categories[1].pk,
                'external_lender': 'Friend',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        debt = ExternalDebt.objects.get(transaction_id=response.data['id'])
        self.assertEqual(debt.lender, 'Friend')
        self.assertEqual(debt.amount, Decimal('5.00'))
        self.assertEqual(response.data['external_debt']['id'], debt.pk)
        self.assertEqual(response.data['funding_transfer'], None)
        account.refresh_from_db()
        self.assertEqual(account.balance, Decimal('0.00'))

        debt_list = self.client.get('/api/debts/')
        self.assertEqual(debt_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(debt_list.data), 1)
        self.assertEqual(debt_list.data[0]['lender'], 'Friend')

    def test_another_account_transfers_only_the_shortfall(self):
        expense_account, funding_account = self.accounts
        expense_account.balance = Decimal('5.00')
        funding_account.balance = Decimal('20.00')
        Account.objects.bulk_update(
            [expense_account, funding_account],
            ['balance'],
        )

        response = self.client.post(
            '/api/transactions/',
            {
                'amount': '10.00',
                'account': expense_account.pk,
                'category': self.categories[1].pk,
                'funding_account': funding_account.pk,
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['funding_transfer']['amount'], '5.00')
        self.assertIsNone(response.data['external_debt'])
        expense_account.refresh_from_db()
        funding_account.refresh_from_db()
        self.assertEqual(expense_account.balance, Decimal('0.00'))
        self.assertEqual(funding_account.balance, Decimal('15.00'))
        self.assertEqual(self.client.get('/api/transfers/').data, [])

    def test_editing_and_deleting_external_debt_keeps_balance_in_sync(self):
        account = self.accounts[0]
        account.balance = Decimal('5.00')
        account.save(update_fields=['balance'])
        create_response = self.client.post(
            '/api/transactions/',
            {
                'amount': '10.00',
                'account': account.pk,
                'category': self.categories[1].pk,
                'external_lender': 'Friend',
            },
            format='json',
        )
        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)
        transaction_id = create_response.data['id']

        update_response = self.client.patch(
            f'/api/transactions/{transaction_id}/',
            {'amount': '12.00'},
            format='json',
        )
        self.assertEqual(update_response.status_code, status.HTTP_200_OK)
        debt = ExternalDebt.objects.get(transaction_id=transaction_id)
        self.assertEqual(debt.lender, 'Friend')
        self.assertEqual(debt.amount, Decimal('7.00'))
        account.refresh_from_db()
        self.assertEqual(account.balance, Decimal('0.00'))

        delete_response = self.client.delete(
            f'/api/transactions/{transaction_id}/',
        )
        self.assertEqual(delete_response.status_code, status.HTTP_204_NO_CONTENT)
        account.refresh_from_db()
        self.assertEqual(account.balance, Decimal('5.00'))
        self.assertFalse(ExternalDebt.objects.exists())

    def test_external_debt_can_be_replaced_with_another_account_funding(self):
        expense_account, funding_account = self.accounts
        expense_account.balance = Decimal('5.00')
        funding_account.balance = Decimal('20.00')
        Account.objects.bulk_update(
            [expense_account, funding_account],
            ['balance'],
        )
        create_response = self.client.post(
            '/api/transactions/',
            {
                'amount': '10.00',
                'account': expense_account.pk,
                'category': self.categories[1].pk,
                'external_lender': 'Friend',
            },
            format='json',
        )
        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)

        update_response = self.client.patch(
            f"/api/transactions/{create_response.data['id']}/",
            {'funding_account': funding_account.pk},
            format='json',
        )

        self.assertEqual(update_response.status_code, status.HTTP_200_OK)
        self.assertIsNone(update_response.data['external_debt'])
        self.assertEqual(
            update_response.data['funding_transfer']['amount'],
            '5.00',
        )
        self.assertFalse(ExternalDebt.objects.exists())
        expense_account.refresh_from_db()
        funding_account.refresh_from_db()
        self.assertEqual(expense_account.balance, Decimal('0.00'))
        self.assertEqual(funding_account.balance, Decimal('15.00'))
