import uuid

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_username(self):
        username = uuid.uuid4().hex
        while self.filter(username=username).exists():
            username = uuid.uuid4().hex
        return username

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('An email address is required.')

        email = email.strip().lower()
        if not extra_fields.get('username'):
            extra_fields['username'] = self.create_username()
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)

        if extra_fields.get('is_staff') is not True:
            raise ValueError('A superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('A superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)

    def get_by_natural_key(self, email):
        return self.get(email__iexact=email)


class User(AbstractUser):
    # Keep the inherited username column for compatibility with existing auth_user rows.
    id = models.AutoField(primary_key=True, verbose_name='ID')
    email = models.EmailField(unique=True)
    groups = models.ManyToManyField(
        'auth.Group',
        blank=True,
        db_table='auth_user_groups',
        related_name='user_set',
        related_query_name='user',
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        blank=True,
        db_table='auth_user_user_permissions',
        related_name='user_set',
        related_query_name='user',
    )

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []
    objects = UserManager()

    class Meta:
        db_table = 'auth_user'

    def __str__(self):
        return self.email
