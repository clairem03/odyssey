// Known credentials seeded into the E2E database by globalSetup.
// Import these in specs instead of hardcoding strings.

const PARTICIPANT = {
  first_name: 'E2E',
  last_name:  'Participant',
  email:      'e2e_participant@test.com',
  password:   'Password1!',
  role:       'participant',
};

const ORG_USER = {
  first_name: 'E2E',
  last_name:  'Org',
  email:      'e2e_org@test.com',
  password:   'Password1!',
  role:       'organization',
};

const ADMIN = {
  first_name: 'E2E',
  last_name:  'Admin',
  email:      'e2e_admin@test.com',
  password:   'Password1!',
  role:       'admin',
};

// Pre-seeded registration for PARTICIPANT — used by the My Trips test
const PROGRAM = {
  program_name:     'E2E Hike',
  description:      'A test trip for E2E automation',
  max_participants: 10,
  start_date:       '2027-08-01',
  end_date:         '2027-08-05',
  cost:             75,
  category:         'Hiking',
  status:           'open',
};

// No pre-seeded registration — used by the browse/register tests
const PROGRAM_BROWSE = {
  program_name:     'E2E Kayak Trip',
  description:      'A browseable trip for E2E automation',
  max_participants: 10,
  start_date:       '2027-09-01',
  end_date:         '2027-09-03',
  cost:             50,
  category:         'Kayaking',
  status:           'open',
};

module.exports = { PARTICIPANT, ORG_USER, ADMIN, PROGRAM, PROGRAM_BROWSE };
