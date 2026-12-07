# Email Notifications

All emails are sent via Brevo SMTP using `Backend/utils/mailer.js`.  
Sender: `Odyssey <SENDER_EMAIL>` (set in `.env`)

---

## Account & Authentication

### Welcome Email
- **Trigger:** New user account created
- **From:** Odyssey
- **To:** New user
- **Subject:** `Welcome to Odyssey!`
- **Source:** `Backend/controllers/usersController.js` → `createUser`

---

## Registrations

### Registration Confirmed
- **Trigger:** Participant successfully registers for a program
- **From:** Odyssey
- **To:** Registered participant
- **Subject:** `Registration Confirmed — <program name>`
- **Content:** Trip name, dates, cost
- **Source:** `Backend/controllers/registrationsController.js` → `createRegistration`

### New Registration Alert (Org)
- **Trigger:** Participant successfully registers for a program
- **From:** Odyssey
- **To:** Organization that owns the program
- **Subject:** `New Registration — <program name>`
- **Content:** Participant name
- **Source:** `Backend/controllers/registrationsController.js` → `createRegistration`

### Trip Full Alert (Org)
- **Trigger:** Registration that fills the last available spot
- **From:** Odyssey
- **To:** Organization that owns the program
- **Subject:** `Trip Full — <program name>`
- **Content:** Max participant count reached
- **Source:** `Backend/controllers/registrationsController.js` → `createRegistration`

### Payment Receipt
- **Trigger:** Participant pays for one or more registrations
- **From:** Odyssey
- **To:** Paying participant
- **Subject:** `Payment Receipt — Odyssey`
- **Content:** Line items (trip name, date, cost per trip), total
- **Source:** `Backend/controllers/registrationsController.js` → `payRegistrations`

### Waitlist Promotion
- **Trigger:** Admin updates a registration status from `waitlisted` → `active`
- **From:** Odyssey
- **To:** Promoted participant
- **Subject:** `You're In! — <program name>`
- **Content:** Trip name, start date
- **Source:** `Backend/controllers/registrationsController.js` → `updateRegistration`

### Registration Cancelled
- **Trigger:** Participant or admin deletes a registration
- **From:** Odyssey
- **To:** Participant whose registration was deleted
- **Subject:** `Registration Cancelled — <program name>`
- **Content:** Trip name, start date
- **Source:** `Backend/controllers/registrationsController.js` → `deleteRegistration`

---

## Programs & Trip Leaders

### Leader Appointment
- **Trigger:** Organization assigns a participant as a trip leader
- **From:** Odyssey
- **To:** Newly appointed trip leader
- **Subject:** `You've been assigned as a Trip Leader — <program name>`
- **Content:** Program name, start date
- **Source:** `Backend/controllers/programsController.js` → `addLeader`

### Trip Announcement
- **Trigger:** Trip leader sends an announcement to their trip
- **From:** Odyssey
- **To:** All active participants of the program
- **Subject:** Leader-defined subject
- **Content:** Leader-defined message, program name footer
- **Source:** `Backend/controllers/programsController.js` → `announceToParticipants`

---

## Organizations

### Organization Verified
- **Trigger:** Admin flips `is_verified` to `true` on an organization
- **From:** Odyssey
- **To:** User account linked to the organization
- **Subject:** `Your Organization Has Been Verified — <org name>`
- **Content:** Organization name, confirmation that programs can now be created
- **Source:** `Backend/controllers/orgController.js` → `updateOrganization` (admin path only)

---

## Scheduled Jobs

### Pre-Trip Reminder
- **Trigger:** Daily cron at 8:00 AM — fires for any trip starting exactly 2 days from now
- **From:** Odyssey
- **To:** All active participants of the upcoming trip
- **Subject:** `Your Trip is in 2 Days — <program name>`
- **Content:** Trip name, start date; itinerary and packing list if populated on the program
- **Source:** `Backend/utils/scheduler.js` (registered in `server2.js` on startup)
