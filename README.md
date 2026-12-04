# Stark

Stark is a personal finance app for managing accounts and money activity in one
place.

## Setup and run

### Prerequisites

- Python 3.12 or newer
- Node.js and npm

### Backend

From the project root, create and activate a virtual environment, then install
the Python dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

On macOS or Linux, activate the environment with:

```sh
source .venv/bin/activate
```

Set a development secret key in your current terminal session:

```powershell
$env:DJANGO_SECRET_KEY = (python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())")
```

On macOS or Linux, set the key with:

```sh
export DJANGO_SECRET_KEY="$(python -c 'from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())')"
```

From the project root, create the SQLite database tables and start the API
server:

```sh
python manage.py migrate
python manage.py runserver
```

The backend runs at `http://localhost:8000`. Keep it running while using the
frontend. The development secret key is local to the current terminal session;
set it again in a new session. Never use a development key in production.

Backend request logs are written to `logs/backend.log` and rotated after 5 MB,
with three backups retained. Each entry records the request method, path, status
code, and duration; request bodies, query strings, and authorization headers
are not logged. Other Django and application logs also appear in the terminal.

### Frontend

Open a second terminal from the project root and run:

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite (by default, `http://localhost:5173`). The frontend
uses `http://localhost:8000/api` by default. To use a different backend URL,
set `VITE_API_BASE_URL` before starting Vite.

## The problem Stark solves

People often manage money across several bank, wallet, and cash accounts, while
transactions, transfers, budgets, and borrowing records are tracked separately
in different places. This makes it difficult to see an accurate overall
balance, understand spending, and keep track of financial commitments.

Stark brings this information into one personal workspace. Users can manage
multiple accounts, record and review transactions and transfers, organize
activity with categories, set monthly budgets, and track expense shortfalls
covered by an external lender. A consolidated dashboard helps users understand
their finances without switching between separate records.

Stark currently relies on users to enter their financial activity; it does not
connect directly to banks or import transactions automatically.
