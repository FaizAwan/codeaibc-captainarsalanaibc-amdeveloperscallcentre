# AM.DeveloperCallCentreSystem
A complete, production-ready Multi-Tenant Call Center Management SaaS Web Application built with **Python Django**, **PostgreSQL**, and a vanilla **HTML/JavaScript** frontend using **Fetch API** and **StyleX** for styling.

## Features

- **Multi-tenant SaaS** with strict tenant isolation (`tenant_id` on every tenant-owned table)
- **Four roles**: Super Admin, Tenant Admin, Supervisor, Call Center Agent
- **Super Admin Dashboard**: manage tenants, users, subscriptions, payments, audit logs, impersonation
- **Tenant Admin Dashboard**: manage business profile, supervisors, agents, customers, calls, tickets, follow-ups
- **Supervisor Dashboard**: monitor team agents, calls, tickets, follow-ups, overdue alerts
- **Agent Dashboard**: my calls, tickets, follow-ups, performance, activity history
- **Subscription & Payments**: PKR 6,000/month, JazzCash, EasyPaisa, Debit/Credit Card, Bank Transfer (Super Admin approval), receipt upload, expiry blocking, reminders
- **Call Management**: add, edit, delete, search, status, type, duration, customer, agent, notes, history
- **Ticket Management**: create, edit, delete, search, assign agent/supervisor, priority (Low/Medium/High/Urgent), status (Open/Assigned/In Progress/Pending/Resolved/Closed), internal notes, reassignment, resolution tracking, overdue alerts
- **Follow-up Management**: add, edit, delete, search, assign, date/time, notes, pending/completed tracking, reminders
- **Public Website**: Home, About, Features, Services, Contact, Sign Up, Login; contact form saved to PostgreSQL
- **AJAX everywhere**: Fetch API + JSON, CSRF protection, loading indicators, success/error messages
- **Security**: Django password hashing, RBAC, tenant isolation, CSRF, XSS, SQL injection protection via ORM, secure sessions, rate limiting, audit logs, environment variables
- **Live Activity**: heartbeat-based online status, audit logs, active calls/tickets monitoring
- **Reports**: printable, date-filtered, exportable
- **Light/Dark mode**, responsive sidebar, mobile-friendly

## Tech Stack

- Backend: Python 3.10+, Django 4.2+
- Database: PostgreSQL
- Frontend: HTML5, JavaScript (Fetch API), StyleX CSS
- Authentication: Django built-in auth + custom role middleware

## Project Structure

```
AM.DeveloperCallCentreSystem/
├── manage.py
├── requirements.txt
├── .env.example
├── README.md
├── callcentre/                 # Django project config
│   ├── __init__.py
│   ├── settings.py
│   ├── urls.py
│   ├── wsgi.py
│   ├── asgi.py
│   └── middleware.py           # Tenant isolation, role, subscription middleware
├── accounts/                   # Custom user roles, auth, impersonation
│   ├── models.py
│   ├── views.py
│   ├── urls.py
│   ├── forms.py
│   ├── backends.py
│   ├── signals.py
│   ├── admin.py
│   ├── apps.py
│   ├── migrations/
│   ├── templates/accounts/
│   └── static/
├── tenants/                    # Tenant, Subscription, Payment models
│   ├── models.py
│   ├── views.py
│   ├── urls.py
│   ├── forms.py
│   ├── admin.py
│   ├── apps.py
│   ├── migrations/
│   ├── templates/tenants/
│   └── static/
├── calls/                      # Call, Customer models
│   ├── models.py
│   ├── views.py
│   ├── urls.py
│   ├── forms.py
│   ├── admin.py
│   ├── apps.py
│   ├── migrations/
│   ├── templates/calls/
│   └── static/
├── tickets/                    # Ticket, FollowUp models
│   ├── models.py
│   ├── views.py
│   ├── urls.py
│   ├── forms.py
│   ├── admin.py
│   ├── apps.py
│   ├── migrations/
│   ├── templates/tickets/
│   └── static/
├── core/                       # Public website, notifications, activity logs, dashboard APIs
│   ├── models.py
│   ├── views.py
│   ├── urls.py
│   ├── forms.py
│   ├── admin.py
│   ├── apps.py
│   ├── migrations/
│   ├── templates/core/
│   └── static/
├── database/
│   └── schema.sql              # Reference SQL schema (PostgreSQL)
├── tests/
│   ├── test_tenant_isolation.py
│   ├── test_subscriptions.py
│   ├── test_ticket_assignment.py
│   └── test_role_permissions.py
├── static/
│   ├── css/stylex.css          # StyleX utility classes
│   ├── js/app.js               # Shared AJAX helpers, theme, notifications
│   └── js/chart.js             # Chart.js CDN wrapper for dashboards
├── media/                      # User uploads (payment receipts, etc.)
└── templates/
    └── base.html               # Base template with sidebar, navbar, modals
```

## Installation

### 1. Clone and create virtual environment

```bash
python -m venv venv
source venv/bin/activate   # Linux/macOS
# or
venv\Scripts\activate      # Windows
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```
SECRET_KEY=your-django-secret-key
DEBUG=False
ALLOWED_HOSTS=localhost,127.0.0.1,yourdomain.com

DB_NAME=callcentre_db
DB_USER=callcentre_user
DB_PASSWORD=your-secure-password
DB_HOST=localhost
DB_PORT=5432

EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
DEFAULT_FROM_EMAIL=noreply@yourdomain.com

# Optional: JazzCash / EasyPaisa merchant credentials
JAZZCASH_MERCHANT_ID=
JAZZCASH_PASSWORD=
EASYPAISA_MERCHANT_ID=
EASYPAISA_PASSWORD=
```

### 4. PostgreSQL setup

```bash
sudo -u postgres createdb callcentre_db
sudo -u postgres createuser -P callcentre_user
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE callcentre_db TO callcentre_user;"
```

### 5. Migrate and create super admin

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

### 6. Run the development server

```bash
python manage.py runserver
```

Open http://127.0.0.1:8000/

## Deployment

- Set `DEBUG=False` in `.env`
- Configure `ALLOWED_HOSTS` with your domain
- Use a production WSGI server (Gunicorn + Nginx)
- Collect static files: `python manage.py collectstatic`
- Set up PostgreSQL backups (e.g., `pg_dump` cron job)
- Configure HTTPS with valid SSL certificates

## Testing

```bash
python manage.py test
```

## Super Admin First Steps

1. Create your super admin account via `createsuperuser`
2. Log in at `/admin/` or `/super-admin/login/`
3. Create subscription plans (default: PKR 6,000/month)
4. Register tenants or approve pending tenant registrations
5. Monitor platform activity from the Super Admin Dashboard

## Security Notes

- Never commit `.env` to version control
- Rotate `SECRET_KEY` in production
- Enable PostgreSQL SSL in production
- Set up regular database backups
- Review audit logs regularly in the Super Admin panel

## License

Proprietary - AM.DeveloperCallCentreSystem