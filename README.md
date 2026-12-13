# playwright-api-tests

[![API tests](https://github.com/abhidoteth/playwright-api-tests/actions/workflows/api-tests.yml/badge.svg)](https://github.com/abhidoteth/playwright-api-tests/actions/workflows/api-tests.yml)

Playwright API tests for [Restful Booker](https://restful-booker.herokuapp.com/apidoc/index.html), a public practice API for hotel bookings.

**What it shows**

- 14 API tests: 3 auth, 5 booking lifecycle (create, read, PUT, PATCH, delete), 6 negative
- Checks on the response shape (field names and types), not only status codes
- Test isolation: every test creates its own booking and deletes it, so tests run in parallel
- A known API bug kept as an expected failure (`test.fail`), so it stays visible without breaking the build
- GitHub Actions on every push, every pull request and once a day, with the HTML report uploaded

**Stack:** JavaScript, Node 20+, Playwright Test (API only, no browser download), GitHub Actions

## Quick start

```bash
npm ci
npx playwright test
npx playwright show-report
```

Sample output:

```text
Running 14 tests using 4 workers
  ✓   3 tests/bookings.spec.js › create a booking: returns an id and saves exactly what we sent (1.0s)
  ✓   8 tests/health-auth.spec.js › login with a wrong password is refused (586ms)
  ...
  ✘  14 tests/negative.spec.js › known bug: a price sent as text is accepted and saved as null (1.1s)

  14 passed (4.9s)
```

Test 14 is marked as an expected failure, so its ✘ counts as a pass. If the API is ever fixed, that test fails and tells you.

## Folder map

```text
tests/fixtures.js          shared fixtures: login token, a fresh booking per test, cleanup
tests/health-auth.spec.js  health check and login
tests/bookings.spec.js     booking lifecycle
tests/negative.spec.js     no token, fake token, unknown id, missing fields, known bug
playwright.config.js       base URL, retries on CI, HTML report
.github/workflows/         api-tests.yml: push, pull request, daily
```

## Why I chose this

- **A public practice API.** All the code and data can be public, with no company data.
- **API tests only.** There's no browser to start, so the whole suite runs in about 5 seconds.
- **One booking per test, from a fixture.** Tests don't share data, so they run in parallel and in any order.
- **The known bug stays as `test.fail`.** It's tracked in the suite, not hidden or deleted. If the API is fixed, the test tells you.

## Test cases

| # | File | Test case | Expected result |
|---|------|-----------|-----------------|
| 1 | health-auth | Health check | `GET /ping` answers 201 |
| 2 | health-auth | Log in with the demo account | 200 and a token |
| 3 | health-auth | Log in with a wrong password | "Bad credentials" and no token |
| 4 | bookings | Create a booking | 200, a booking id, data saved exactly as sent |
| 5 | bookings | Get a booking by id | Same data, right field types and date format |
| 6 | bookings | Update a booking (PUT) | All fields replaced, also on a fresh read |
| 7 | bookings | Partial update (PATCH) | Only the sent fields change |
| 8 | bookings | Delete a booking | 201, then the booking answers 404 |
| 9 | negative | Update without a token | 403 and the booking is unchanged |
| 10 | negative | Partial update with a fake token | 403 |
| 11 | negative | Delete without a token | 403 and the booking is still there |
| 12 | negative | Get a booking that does not exist | 404 |
| 13 | negative | Create a booking with missing fields | Refused (4xx or 5xx) |
| 14 | negative | Known bug: price sent as text | Should be refused, but the API saves it as null. Marked as an expected failure |

## How it is built

- Each test gets its own booking from a fixture (`tests/fixtures.js`) and everything it creates is deleted afterwards. Tests do not depend on each other or on shared data, so they run in parallel.
- Test data is fake, with a unique last name per booking.
- The login is the public demo login from the Restful Booker docs.
- On CI a failed test is retried once, because the practice API is shared and sometimes slow. The HTML report is uploaded as an artifact on every run.

## API issues the tests show

- A failed login answers 200 instead of 401.
- A delete answers 201 instead of 200 or 204.
- A booking with missing fields gives a 500 instead of a 400.
- A price sent as text is accepted and saved as null (test 14).
