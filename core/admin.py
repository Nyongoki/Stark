from django.contrib import admin

from core.models import Account, Budget, Category, Transaction, Transfer


admin.site.register([Account, Category, Transaction, Transfer, Budget])
