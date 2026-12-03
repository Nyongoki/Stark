from rest_framework import status
from rest_framework.test import APITestCase

from users.models import User


class AuthenticationApiTests(APITestCase):
    def setUp(self):
        self.email = 'person@example.test'
        self.password = 'Secure!Rivermoss47#'

    def test_registration_creates_email_user_without_returning_password(self):
        response = self.client.post(
            '/api/auth/register/',
            {
                'email': self.email.upper(),
                'first_name': 'Test',
                'password': self.password,
                'password_confirm': self.password,
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['email'], self.email)
        self.assertNotIn('password', response.data)
        self.assertNotIn('password_confirm', response.data)
        user = User.objects.get(email=self.email)
        self.assertTrue(user.check_password(self.password))

    def test_registration_rejects_duplicate_email_case_insensitively(self):
        User.objects.create_user(self.email, self.password)

        response = self.client.post(
            '/api/auth/register/',
            {
                'email': self.email.upper(),
                'password': self.password,
                'password_confirm': self.password,
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 1)

    def test_registration_rejects_password_mismatch(self):
        response = self.client.post(
            '/api/auth/register/',
            {
                'email': self.email,
                'password': self.password,
                'password_confirm': 'Different!Password93',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(email=self.email).exists())

    def test_registration_rejects_weak_password(self):
        response = self.client.post(
            '/api/auth/register/',
            {
                'email': self.email,
                'password': '123',
                'password_confirm': '123',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(email=self.email).exists())

    def test_jwt_login_protects_finance_api_and_blacklists_refresh_token(self):
        User.objects.create_user(self.email, self.password)

        unauthenticated_response = self.client.get('/api/accounts/')
        self.assertEqual(
            unauthenticated_response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        login_response = self.client.post(
            '/api/auth/token/',
            {'email': self.email.upper(), 'password': self.password},
            format='json',
        )
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_response.data['access']}"
        )
        profile_response = self.client.get('/api/auth/me/')
        self.assertEqual(profile_response.status_code, status.HTTP_200_OK)
        self.assertEqual(profile_response.data['email'], self.email)
        self.assertEqual(self.client.get('/api/accounts/').status_code, status.HTTP_200_OK)

        blacklist_response = self.client.post(
            '/api/auth/token/blacklist/',
            {'refresh': login_response.data['refresh']},
            format='json',
        )
        self.assertEqual(blacklist_response.status_code, status.HTTP_200_OK)

        refresh_response = self.client.post(
            '/api/auth/token/refresh/',
            {'refresh': login_response.data['refresh']},
            format='json',
        )
        self.assertEqual(refresh_response.status_code, status.HTTP_401_UNAUTHORIZED)
