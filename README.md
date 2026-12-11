# Finance Planner

## Project Overview

Finance Planner is a personal household finance application designed to replace traditional spreadsheet-based budget tracking with a modern, visual and interactive web application.

The goal of the project is not only to record income and expenses, but also to make financial behavior understandable over time through structured data, filtering options and visual analytics.

The application is developed as a private learning and portfolio project with a practical real-life use case: long-term household budget planning, expense analysis and financial overview for families.

## Motivation

Many private household finance tools are either too complex, cloud-based or not flexible enough for individual planning needs.
This project focuses on a local, lightweight and customizable solution that allows users to track their finances transparently and analyze their spending behavior in detail.

## Core Features

### Data Tracking

* Create, edit and delete financial entries
* Track income and expenses
* Assign entries to categories and subcategories
* Assign entries to persons
* Store descriptions, notes and dates for each entry
* Separate income and expense categories

### Analytics

* Monthly balance overview
* Income, expense and savings calculation
* Expense summary by category
* Category-based analysis for selected time periods
* Monthly and yearly views
* Visual preparation for chart-based analysis

### Filtering and Time Selection

* Select specific months
* Select full years
* Prepare data for custom time ranges
* Analyze entries based on selected periods

## Screenshots

The following screenshots use a separate demo database with fictional data only.

### Analytics Overview

The analytics page provides an overview of income, expenses and balance for the selected time period.

![Analytics overview](docs/screenshots/analytics-overview.png)

### Category Expense Analysis

Expenses can be summarized by category to better understand the distribution of spending across different areas.

![Category expense analysis](docs/screenshots/category-expenses.png)

### Entries Overview

The entries overview shows individual transactions with their date, amount, description, category, subcategory and assigned person.

![Entries overview](docs/screenshots/entries-overview.png)

## Tech Stack

### Backend

* Java
* Spring Boot
* JDBC / Repository structure
* REST API
* SQLite database
* Spring Security with server-side sessions and BCrypt password hashes

### Frontend

* React
* JavaScript
* Bootstrap
* Chart.js

### Database

* SQLite
* Relational database schema
* Tables for persons, categories, subcategories and entries

## Local authentication setup

The application has no public registration. On startup, it creates the missing local users
`jonas` and `annina` only when their password environment variables are present. Existing users
and password hashes are never overwritten.

Set the variables in the terminal that starts the backend, for example in PowerShell:

```powershell
$env:FINANCE_PLANNER_JONAS_PASSWORD = '<choose-a-strong-local-password>'
$env:FINANCE_PLANNER_ANNINA_PASSWORD = '<choose-a-different-strong-local-password>'
mvn spring-boot:run -f backend/pom.xml
```

Do not put real passwords in `application.properties`, source files or Git. Passwords are stored
in SQLite only as BCrypt hashes. If a user was already created, changing the environment variable
does not reset that user's password.

`Person` and `User` deliberately remain separate concepts: a person is the household member to
whom a financial entry belongs; a user is the authenticated person who created or last edited the
record. Both users share and can edit the complete household dataset. Analytics therefore remains
household-wide and is not filtered by the logged-in user.

## Session, CSRF and frontend origin

Authentication uses an HTTP-only `JSESSIONID` cookie. The React app first retrieves a CSRF token
from `/auth/csrf` and sends it in the `X-XSRF-TOKEN` header for every modifying request. Every API
request uses `credentials: 'include'`, so a browser reload restores the existing backend session
through `/auth/me`.

For local Vite development, the only permitted browser origin is `http://localhost:5173`. Override
it for another deployment with `FINANCE_PLANNER_FRONTEND_ORIGIN`; this must be one exact trusted
origin, not `*`. When serving over HTTPS, also set `FINANCE_PLANNER_SECURE_COOKIES=true`. The local
default is `false` so cookies work on plain `http://localhost`.

The frontend API address defaults to `http://localhost:8080` and can be changed at build or dev
startup with `VITE_API_BASE_URL`.

## Description suggestions

On the new-entry page, typing at least two characters in the description field offers up to
eight suggestions from the shared household history. Search ignores case and surrounding
whitespace and matches the beginning of a description. Suggestions are ranked by usage count,
then the latest booking date and entry ID. Arrow keys, Enter, Escape and mouse selection are
supported; free text remains available.

Selecting a suggestion fills its description and the most frequently used active
category/subcategory pair (using the same recency tie-break). Archived assignments still help
recognize a description, but are never selected. If no active pair exists, the current assignment
is retained. Subsequent manual changes take precedence until another suggestion is selected.
Person selection and saving work as before.

The authenticated `GET /entries/description-suggestions?q=Re` endpoint returns only the small
suggestion list; it does not filter by the user who created historical entries. Matching and
ranking happen in the backend. No separate suggestion store or external service is used.

## Architecture and local verification

The Spring Boot backend is a single application. Controllers define HTTP contracts, services
apply household rules, and JDBC repositories bind SQL parameters and map rows. DTOs define
read models such as entry suggestions and analytics summaries. Archive flags control selection
for new entries while historical data stays available to analytics and filters.

All production repositories obtain SQLite connections from `DatabaseConnection`. From the
repository root or `backend` the local default is `database/finance.db` in the checkout.
For a packaged JAR or a different database, set `FINANCE_PLANNER_DATABASE_URL` to an absolute
JDBC URL, for example `jdbc:sqlite:C:/FinancePlanner/data/household.db`. Startup migrations
upgrade an existing Finance Planner database. `InitialUserBootstrap` then initializes missing
accounts. See [backend setup](backend/README.md).

In React, `App` handles routes and `AuthProvider` restores the session. Pages coordinate each
workflow, components render or edit its data, and domain API modules in `frontend/src/api`
use `apiClient` for session credentials, CSRF, JSON and error handling. The backend computes
financial aggregates. The frontend formats and displays them.

- From `backend`, `mvn verify` runs the backend tests and builds the application. Database tests
  use isolated SQLite fixtures.
- From `frontend`, run `npm ci` on first setup, then `npm test`, `npm run lint` and `npm run build`.
- See [ROADMAP.md](ROADMAP.md) for planned work and [AGENTS.md](AGENTS.md) for repository conventions.
- The [maintenance report](docs/wartungsbericht.md) documents the architecture review, verification and outstanding operational work.

## Project Goals

The main goals of this project are:

* Building a complete full-stack application from database to frontend
* Improving practical experience with Java, Spring Boot and React
* Designing a clean and maintainable backend structure
* Working with relational data models
* Creating useful analytics from financial data
* Developing a project with a realistic private use case
* Handling local and demo data separately to avoid exposing personal information

## Learning Focus

This project helps strengthen several important software development skills:

* Backend development with Java and Spring Boot
* REST API design
* Database modeling and SQL
* Repository and service layer structure
* Dependency injection with Spring
* Frontend development with React
* State management and component-based UI design
* Data visualization with Chart.js
* Git-based version control
* Iterative project development
