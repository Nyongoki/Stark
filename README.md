# Stark

Set the `DJANGO_SECRET_KEY` environment variable before running the Django app.

## Authentication API

- `POST /api/auth/register/` creates an account using `email`, `password`, and `password_confirm`; `first_name` and `last_name` are optional.
- `POST /api/auth/token/` accepts an email and password and returns access and refresh tokens.
- `POST /api/auth/token/refresh/` exchanges a refresh token for a new access token.
- `POST /api/auth/token/blacklist/` invalidates a refresh token when logging out.
- `GET /api/auth/me/` returns the signed-in user's profile. Send the access token as `Authorization: Bearer <access-token>`.

## To do

- [ ] Add safeguards so account/category changes cannot leave financial records or balances inconsistent, including changes made through Django admin.
- [ ] Install and configure `django-cors-headers` to allow requests from the React development origin.
- [ ] Build the React app pages and components, then connect them to the finance APIs.
- [ ] Run end-to-end checks for the authentication and finance workflows.
