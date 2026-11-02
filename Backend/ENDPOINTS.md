# API Endpoints

## Auth (`/users`)
| Method | Path | Who | Description |
|--------|------|-----|-------------|
| POST | /users/register | Anyone | Register a new user |
| POST | /users/login | Anyone | Login, sets JWT cookie |
| POST | /users/logout | Anyone | Clears JWT cookie |

## Users (`/users`)
| Method | Path | Who | Description |
|--------|------|-----|-------------|
| GET | /users/me | Authenticated | Get logged-in user info from JWT |
| GET | /users | Authenticated | Get all users (optionally filter by role) |
| GET | /users/:id | Authenticated | Get user by ID |
| POST | /users | Anyone | Create a user |
| PUT | /users/:id | Owner | Update a user |
| DELETE | /users/:id | Owner | Delete a user |

## Sensitive Info (`/users`)
| Method | Path | Who | Description |
|--------|------|-----|-------------|
| GET | /users/:id/sensitive | Owner or Admin | Get sensitive info for a user |
| PUT | /users/:id/sensitive | Owner or Admin | Create or update sensitive info for a user |

## Programs (`/programs`)
| Method | Path | Who | Description |
|--------|------|-----|-------------|
| GET | /programs | Anyone | Get all programs |
| GET | /programs/:id | Anyone | Get program by ID |
| POST | /programs | Admin | Create a program |
| PUT | /programs/:id | Admin | Update a program |
| DELETE | /programs/:id | Admin | Delete a program |

## Registrations (`/registrations`)
| Method | Path | Who | Description |
|--------|------|-----|-------------|
| GET | /registrations | Anyone | Get all registrations (filter by user_id or program_id) |
| GET | /registrations/full | Anyone | Get registrations joined with user and program data |
| GET | /registrations/:id | Anyone | Get registration by ID |
| POST | /registrations | Authenticated | Create a registration |
| POST | /registrations/pay | Authenticated (owner) | Pay several of your own unpaid registrations at once (`registration_ids`); all-or-nothing, skeleton with no real charge |
| PUT | /registrations/:id | Authenticated | Update a registration |
| DELETE | /registrations/:id | Authenticated | Delete a registration |

## Organizations (`/organizations`)
| Method | Path | Who | Description |
|--------|------|-----|-------------|
| POST | /organizations | Admin | Create an organization (user_id resolved from contact_email) |
| GET | /organizations/:id | Admin or Organization | Get organization by ID |
| PUT | /organizations/:id | Admin or Organization | Update an organization |
| DELETE | /organizations/:id | Admin or Organization | Delete an organization |

### Organization fields (POST / PUT body)
| Field | Description |
|-------|-------------|
| contact_email | Email used to look up and link the user_id |
| name | Organization name (required) |
| description | Organization description |
| organization_type | Type of organization |
| founded_date | Date organization was founded |
| email | Organization contact email |
| phone | Contact phone number |
| website | Organization website URL |
| address | Street address |
| city | City |
| state | State |
| zip_code | Zip code |
| country | Country |
| is_verified | Boolean — verified status |
| is_active | Boolean — active status |

## Notifications (`/notifications`)
| Method | Path | Who | Description |
|--------|------|-----|-------------|
| GET | /notifications | Authenticated | Get the caller's notifications, newest first |
| GET | /notifications/unread-count | Authenticated | Get the caller's unread notification count |
| PUT | /notifications/:id/read | Owner | Mark one notification as read |
| PUT | /notifications/read-all | Authenticated | Mark all of the caller's notifications as read |
