# Employee Management System

A people dashboard built with Java 17, Spring Boot, Spring Data JPA, MySQL, and React/Vite.

## What’s included

- Employee registration and session-based sign-in/sign-out
- Employee directory with add, update, delete, search, and department/status filters
- Dashboard metrics and responsive team-growth visualization
- Role-based access: registered accounts are employees; only an administrator can manage the directory
- BCrypt password hashing and a configurable administrator bootstrap

## Requirements

- Java 17 or newer
- Maven 3.9+
- Node.js 20+
- MySQL 8+

On Windows, if `mvn` is not recognized, download the Maven binary archive from the [official Maven installation page](https://maven.apache.org/install.html), extract it, add its `bin` folder to `PATH`, then close and reopen VS Code. Confirm with `mvn -v`.

## Start the API

Create a MySQL database (or let the configured JDBC URL create it) and set these environment variables as needed:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/employee_management?createDatabaseIfNotExist=true"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-local-mysql-password"
$env:APP_ADMIN_EMAIL = "admin@company.com"
$env:APP_ADMIN_PASSWORD = "a-long-local-password"
```

From `backend`, run:

```powershell
mvn spring-boot:run
```

The administrator is created on the first startup only when both `APP_ADMIN_EMAIL` and `APP_ADMIN_PASSWORD` are set. Use a unique password of at least 12 characters. Public registration always creates an `EMPLOYEE` account; it cannot assign administrator privileges.

### Quick demo without MySQL

For a disposable local check, run with the `demo` profile and set only the bootstrap administrator variables:

```powershell
$env:APP_ADMIN_EMAIL = "admin@company.com"
$env:APP_ADMIN_PASSWORD = "choose-a-local-password-at-least-12-characters"
mvn spring-boot:run "-Dspring-boot.run.profiles=demo"
```

The demo profile uses an in-memory H2 database. All demo accounts and employees are erased when the API stops; use the default MySQL profile for persistent data.

### Sign in to the local demo

Open `http://127.0.0.1:5173`.

Use the email and password you set in `APP_ADMIN_EMAIL` and `APP_ADMIN_PASSWORD` to sign in as the administrator. To test an employee account, register one from the sign-in page or create one from the admin dashboard and choose its temporary password.

As the administrator, try adding an employee, then search or filter the directory and edit it. The employee account can sign in but cannot manage the directory. Do not put real passwords in this README or expose the demo server publicly. Demo data disappears when the API stops; the administrator is recreated from the environment variables at the next demo startup.

## Start the web app

In another terminal, from `frontend`, run:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the API on port 8080. Sign in with the configured administrator to manage the directory. Employee accounts can register and sign in, but cannot access administrator endpoints.

## API overview

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register an employee account |
| `POST` | `/api/auth/login` | Public | Sign in with URL-encoded `email` and `password` |
| `GET` | `/api/auth/csrf` | Public | Get the CSRF token required for state-changing requests |
| `POST` | `/api/auth/logout` | Signed in | End the session |
| `GET` | `/api/auth/me` | Signed in | Get the current account |
| `GET` | `/api/employees` | Admin | List employees |
| `POST` | `/api/employees` | Admin | Add an employee account |
| `PUT` | `/api/employees/{id}` | Admin | Update employee details |
| `DELETE` | `/api/employees/{id}` | Admin | Delete an employee |

Employee create requests require a temporary password of at least 8 characters. Password hashes and credentials are never included in API responses.
