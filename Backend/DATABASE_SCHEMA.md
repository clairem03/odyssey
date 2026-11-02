# Database Schema Documentation

## Tables Overview

| Table                 | Description                                            |
| --------------------- | ------------------------------------------------------ |
| `users`               | Core authentication and identity for all users         |
| `user_sensitive_info` | Sensitive personal data stored separately for security |
| `organizations`       | Organizations registered in the system                 |
| `programs`            | Trips/programs created by organizations                |
| `registrations`       | Tracks which users have registered for which programs  |
| `program_leaders`     | Tracks participants appointed as trip leaders          |
| `notifications`       | In-app notifications for users (e.g. trip announcements) |

---

## `users`

Stores the core authentication and identity information for all users in the system.

| Column              | Type         | Description                                                         |
| ------------------- | ------------ | ------------------------------------------------------------------- |
| `user_id`           | SERIAL       | Primary key, unique identifier for each user                        |
| `first_name`        | VARCHAR(50)  | User's first name                                                   |
| `last_name`         | VARCHAR(50)  | User's last name                                                    |
| `email`             | VARCHAR(100) | User's email address, used for login                                |
| `role`              | VARCHAR(20)  | User's role in the system — either `participant`, `admin`, or `org` |
| `password_hash`     | VARCHAR(255) | Hashed password for authentication                                  |
| `student_id_number` | INTEGER      | Student ID number if the user is a student                          |
| `created_at`        | TIMESTAMP    | Timestamp of when the account was created                           |

---

## `user_sensitive_info`

Stores sensitive personal information for users separately from the core users table for security and access control purposes.

| Column                    | Type        | Description                                                              |
| ------------------------- | ----------- | ------------------------------------------------------------------------ |
| `sensitive_info_id`       | SERIAL      | Primary key, unique identifier for each record                           |
| `user_id`                 | INTEGER     | Foreign key referencing `users.user_id` — links sensitive info to a user |
| `dietary_restrictions`    | TEXT        | User's dietary restrictions or preferences                               |
| `medical_info`            | TEXT        | Relevant medical information for the user                                |
| `emergency_contact_name`  | TEXT        | Full name of the user's emergency contact                                |
| `emergency_contact_phone` | VARCHAR(15) | Phone number of the user's emergency contact                             |
| `created_at`              | TIMESTAMPTZ | Timestamp of when the record was created                                 |
| `updated_at`              | TIMESTAMPTZ | Timestamp of when the record was last updated                            |

---

## `organizations`

Stores information about organizations registered in the system. Each organization is tied to a user account used for login.

| Column              | Type         | Description                                                                                    |
| ------------------- | ------------ | ---------------------------------------------------------------------------------------------- |
| `organization_id`   | SERIAL       | Primary key, unique identifier for each organization                                           |
| `user_id`           | INTEGER      | Foreign key referencing `users.user_id` — the user account used to log in as this organization |
| `name`              | VARCHAR(255) | Name of the organization                                                                       |
| `description`       | TEXT         | Brief description of the organization                                                          |
| `organization_type` | VARCHAR(100) | Type of organization e.g. nonprofit, club, company                                             |
| `founded_date`      | DATE         | Date the organization was founded                                                              |
| `email`             | VARCHAR(255) | Organization's contact email                                                                   |
| `phone`             | VARCHAR(15)  | Organization's contact phone number                                                            |
| `website`           | VARCHAR(255) | Organization's website URL                                                                     |
| `address`           | TEXT         | Street address of the organization                                                             |
| `city`              | VARCHAR(100) | City of the organization                                                                       |
| `state`             | VARCHAR(100) | State of the organization                                                                      |
| `zip_code`          | VARCHAR(10)  | Zip code of the organization                                                                   |
| `country`           | VARCHAR(100) | Country of the organization                                                                    |
| `is_verified`       | BOOLEAN      | Whether the organization has been verified by an admin                                         |
| `is_active`         | BOOLEAN      | Whether the organization is currently active                                                   |
| `created_at`        | TIMESTAMPTZ  | Timestamp of when the organization was created                                                 |
| `updated_at`        | TIMESTAMPTZ  | Timestamp of when the organization was last updated                                            |

---

## `programs`

Stores information about trips or programs created by organizations that participants can register for.

| Column             | Type        | Description                                                                                         |
| ------------------ | ----------- | --------------------------------------------------------------------------------------------------- |
| `program_id`       | SERIAL      | Primary key, unique identifier for each program                                                     |
| `organization_id`  | INTEGER     | Foreign key referencing `organizations.organization_id` — the organization that created the program |
| `program_name`     | VARCHAR     | Name of the program                                                                                 |
| `description`      | TEXT        | Description of the program                                                                          |
| `max_participants` | INTEGER     | Maximum number of participants allowed                                                              |
| `start_date`       | DATE        | Start date of the program                                                                           |
| `end_date`         | DATE        | End date of the program                                                                             |
| `created_at`       | TIMESTAMPTZ | Timestamp of when the program was created                                                           |
| `cost`             | NUMERIC     | Cost to register for the program                                                                    |
| `category`         | VARCHAR     | Category or type of program                                                                         |
| `image_url`        | TEXT        | URL to an image representing the program                                                            |
| `itinerary`        | TEXT        | Detailed itinerary for the program                                                                  |
| `packing_list`     | TEXT        | Suggested packing list for participants                                                             |
| `fullness`         | VARCHAR     | Indicates how full the program is                                                                   |
| `status`           | VARCHAR     | Current status of the program e.g. active, cancelled, completed                                     |
| `waiver`           | TEXT        | Waiver text participants must agree to                                                              |

---

## `registrations`

Junction table that tracks which users have registered for which programs.

| Column              | Type        | Description                                                                       |
| ------------------- | ----------- | --------------------------------------------------------------------------------- |
| `registration_id`   | SERIAL      | Primary key, unique identifier for each registration                              |
| `user_id`           | INTEGER     | Foreign key referencing `users.user_id` — the participant who registered          |
| `program_id`        | INTEGER     | Foreign key referencing `programs.program_id` — the program being registered for  |
| `registration_date` | TIMESTAMP   | Date and time the registration was made                                           |
| `status`            | VARCHAR(20) | Current status of the registration e.g. pending, confirmed, cancelled, waitlisted |
| `paid`              | BOOLEAN     | Whether the participant has paid for the program                                  |
| `waiver`            | TEXT        | The waiver agreed to at time of registration                                      |

---

## `program_leaders`

Tracks which participants have been appointed as trip leaders for specific programs by an organization. A user's global role does not change when appointed as a leader — this table grants leader status within a specific program only.

| Column       | Type    | Description                                                                            |
| ------------ | ------- | -------------------------------------------------------------------------------------- |
| `id`         | SERIAL  | Primary key, unique identifier for each record                                         |
| `program_id` | INTEGER | Foreign key referencing `programs.program_id` — the program the leader is appointed to |
| `user_id`    | INTEGER | Foreign key referencing `users.user_id` — the participant appointed as leader          |

---

## `notifications`

Stores in-app notifications for users. The first source is trip announcements
(see `programs.announceToParticipants`); `type` leaves room for other sources
to be added later without a schema change.

| Column            | Type         | Description                                                            |
| ------------------ | ------------ | ----------------------------------------------------------------------- |
| `notification_id` | SERIAL       | Primary key, unique identifier for each notification                   |
| `user_id`          | INTEGER      | Foreign key referencing `users.user_id` — the recipient                 |
| `program_id`       | INTEGER      | Foreign key referencing `programs.program_id`, nullable — related trip  |
| `type`             | VARCHAR(30)  | Notification source, e.g. `announcement`                                |
| `title`            | VARCHAR(255) | Short title shown in the notification list                              |
| `body`             | TEXT         | Full notification text                                                  |
| `is_read`          | BOOLEAN      | Whether the recipient has read it, defaults to `false`                  |
| `created_at`       | TIMESTAMPTZ  | Timestamp of when the notification was created                         |

---

## Relationships

```
users ──────────────────── user_sensitive_info
  │                         (one-to-one)
  │
  ├── organizations
  │     (one-to-one)
  │       │
  │       └── programs
  │             (one-to-many)
  │               │
  │               ├── registrations ── users
  │               │    (many-to-many junction)
  │               │
  │               └── program_leaders ── users
  │                    (many-to-many junction)
  │
  ├── registrations
  │     (via user_id)
  │
  └── program_leaders
        (via user_id)
```
