# API Endpoints

## Auth (`/users`)
| Method | Path | Auth Required | Description |
|--------|------|---------------|-------------|
| POST | /users/register | No | Register a new user |
| POST | /users/login | No | Login, sets JWT cookie |
| POST | /users/logout | No | Clears JWT cookie |

## Users (`/users`)
| Method | Path | Auth Required | Description |
|--------|------|---------------|-------------|
| GET | /users/me | Yes | Get logged-in user info from JWT |
| GET | /users | No | Get all users (optionally filter by role) |
| GET | /users/:id | No | Get user by ID |
| POST | /users | No | Create a user |
| PUT | /users/:id | Yes | Update a user (owner only) |
| DELETE | /users/:id | Yes | Delete a user (owner only) |

## Sensitive Info (`/users`)
| Method | Path | Auth Required | Description |
|--------|------|---------------|-------------|
| GET | /users/:id/sensitive | Yes | Get sensitive info for a user (owner or admin) |
| PUT | /users/:id/sensitive | Yes | Create or update sensitive info for a user (owner or admin) |

## Programs (`/programs`)
| Method | Path | Auth Required | Description |
|--------|------|---------------|-------------|
| GET | /programs | No | Get all programs |
| GET | /programs/:id | No | Get program by ID |
| POST | /programs | Yes | Create a program |
| PUT | /programs/:id | Yes | Update a program |
| DELETE | /programs/:id | Yes | Delete a program |

## Registrations (`/registrations`)
| Method | Path | Auth Required | Description |
|--------|------|---------------|-------------|
| GET | /registrations | No | Get all registrations (filter by user_id or program_id) |
| GET | /registrations/full | No | Get registrations joined with user and program data |
| GET | /registrations/:id | No | Get registration by ID |
| POST | /registrations | No | Create a registration |
| PUT | /registrations/:id | No | Update a registration |
| DELETE | /registrations/:id | No | Delete a registration |
