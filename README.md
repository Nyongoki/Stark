# Stark

Set the `DJANGO_SECRET_KEY` environment variable before running the Django app.

## Authentication API

- `POST /api/auth/register/` creates an account using `email`, `password`, and `password_confirm`; `first_name` and `last_name` are optional.
- `POST /api/auth/token/` accepts an email and password and returns access and refresh tokens.
- `POST /api/auth/token/refresh/` exchanges a refresh token for a new access token.
- `POST /api/auth/token/blacklist/` invalidates a refresh token when logging out.
- `GET /api/auth/me/` returns the signed-in user's profile. Send the access token as `Authorization: Bearer <access-token>`.

## Expense funding

Expenses that exceed the selected account's balance require a funding choice:
provide `funding_account` to transfer the shortfall from another account, or
provide `external_lender` to record the shortfall as an external debt. External
debt records are available through `GET /api/debts/` and are linked to their
expense transactions.

## To do

- [ ] Add safeguards so account/category changes cannot leave financial records or balances inconsistent, including changes made through Django admin.

## Frontend checklist

### Foundation and shared components

- [x] Install and configure `django-cors-headers` to allow requests from the React development origin.
- [x] Replace the empty `App.jsx` with a working app shell, add client-side routing, update the page title, and establish responsive Bootstrap styling.
- [x] Build the API client to send JWT access tokens, refresh expired access tokens, report API validation errors, and blacklist the refresh token on logout.
- [x] Add authentication state and protected routes; redirect signed-out users to login and signed-in users to the dashboard.
- [x] Build a responsive navigation/layout component with links to each finance page, the signed-in email, and logout.
- [x] Add reusable form fields, loading indicators, error alerts, empty states, delete confirmations, and KES/date formatting.

### Pages and forms

- [x] **Login page:** email/password form, validation feedback, and JWT sign-in.
- [x] **Registration page:** email, optional name, password, and password confirmation; display server-side password errors.
- [x] **Dashboard page:** account balances, current-month income/expenses, recent transactions, and budget progress. Uses the existing APIs; add a summary API later if client-side aggregation becomes unwieldy.
- [x] **Accounts page:** list, create, edit, and delete unused accounts; show current balance and confirm deletions. Account balances with transactions or transfers cannot be deleted.
- [x] **Categories page:** list, create, edit, and delete unused categories; choose income or expense type. Used category types are locked to protect existing records.
- [x] **Transactions page:** searchable/listed transactions and create, edit, and delete forms for amount, date, note, account, and category. Any account can be used with either category type.
- [x] **Transaction funding flow:** when an expense exceeds its selected account balance, prompt for either another account to transfer the shortfall from or an external lender; show the recorded debt or transfer. This choice is hidden for ordinary transactions.
- [x] **Transfers page:** list, create, edit, and delete transfers with source account, destination account, amount, date, and note.
- [x] **Budgets page:** list, create, edit, and delete monthly budgets for expense categories; show spent, remaining, and percent used.
- [x] **External debts page:** read-only list of lender, shortfall amount, linked expense, account, and date. Repayment tracking is not part of the current scope.
- [x] **Not-found page:** handle unknown routes.

### Integration and verification

- [x] Connect each page/form to its API endpoint and refresh displayed data after successful changes.
- [x] Handle loading, empty, validation-error, authentication-expiry, and network-error states.
- [ ] Verify registration, login/logout, protected routes, CRUD flows, both expense funding choices, budget totals, and debt visibility at desktop and mobile sizes.
- [ ] Run the frontend lint/build and end-to-end checks.
