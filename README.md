# Stark

Set the `DJANGO_SECRET_KEY` environment variable before running the Django app.

## To do

- [ ] Manually test the accounts, categories, transactions, transfers, and budgets APIs.
- [ ] Add safeguards so account/category changes cannot leave financial records or balances inconsistent, including changes made through Django admin.
- [ ] Implement authentication and decide whether to keep Django's username-based user model or move to email-based accounts.
- [ ] Install and configure `django-cors-headers` to allow requests from the React development origin.
- [ ] Build the React app pages and components, then connect them to the finance APIs.
- [ ] Run end-to-end checks for the authentication and finance workflows.
