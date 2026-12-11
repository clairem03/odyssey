# Odyssey

Odyssey is a trip management web app built for ISU Adventure Rec at Iowa State. Before it, trips were run out of spreadsheets. Odyssey puts trip creation, sign ups, rosters, payments and email updates in one place.

This was our senior design project (team sddec26-08), built over two semesters in 2026.

## What it does

There are four kinds of users, and each one sees a different version of the app.

- **Travelers** browse trips, register and pay, and keep track of their upcoming trips on a list or calendar.
- **Trip leaders** run the trips they're assigned to and see who's coming.
- **Organization leaders** create trips, manage their leaders and rosters, and edit their organization's profile.
- **Admins** add and manage organizations.

Users also get emails for things like new accounts, registration confirmations and full trips. See [EMAIL_NOTIFICATIONS.md](EMAIL_NOTIFICATIONS.md) for the full list.

## Tech stack

- **Frontend:** plain HTML, CSS and JavaScript
- **Backend:** Node.js and Express
- **Database:** PostgreSQL
- **Auth:** JWT stored in httpOnly cookies, passwords hashed with bcrypt
- **Email:** Nodemailer through Brevo SMTP
- **Testing:** Jest and Supertest for unit and integration tests, Playwright for end to end tests, plus load tests
- **Hosting:** an Iowa State VM behind nginx

## Project layout

```
Frontend/   pages and scripts for each role
Backend/    Express API (routes, controllers, middleware), tests
  ENDPOINTS.md        API reference
  DATABASE_SCHEMA.md  database tables
```

## Running it locally

You'll need Node.js and PostgreSQL.

```
cd Backend
npm install
cp .env.example .env    # then fill in your values
psql -d <your db> -f tests/setup/schema.sql
npm start
```

The Express server also serves the frontend, so once it's running, open `http://localhost:<EXPRESS_SERVER_PORT>/landing.html`.

To run the tests:

```
npm test            # unit and integration
npm run test:e2e    # Playwright
```

## Team

- Claire Miller: project manager and client relations
- Annie O'Connor: UI/UX design
- Aubrey Levenhagen: frontend and documentation
- Jongwoo Kim: full stack and integration
- Isaiah Aldiano: security and testing
- Maddie Vosburg: database and schema

Clients: Justin Stout and Chris Peterson, ISU Adventure Rec
Faculty advisor: Prof. Joseph Zambreno

Originally developed on Iowa State's GitLab. This copy keeps the full commit history.
