# playwright-api-tests

[![API tests](https://github.com/abhidoteth/playwright-api-tests/actions/workflows/api-tests.yml/badge.svg)](https://github.com/abhidoteth/playwright-api-tests/actions/workflows/api-tests.yml)

Playwright API tests for [Restful Booker](https://restful-booker.herokuapp.com/apidoc/index.html), a public practice API for hotel bookings.

**What it shows**

- 14 API tests: 1 health check, 2 login, 5 booking lifecycle (create, read, PUT, PATCH, delete), 4 negative, 2 known bugs
- Checks on the response shape (field names and types), not only status codes
- Test isolation: a test that needs a booking creates its own and deletes it afterwards, so tests run in parallel
- Two known API bugs kept as expected failures (`test.fail`), so they stay visible without breaking the build
- GitHub Actions on every push to main, every pull request and once a day, with the HTML report uploaded

**Stack:** JavaScript, Node 20+, Playwright Test (API only, no browser download), GitHub Actions

## Quick start

```bash
npm ci
npx playwright test
npx playwright show-report
```

Sample output (shortened):

```text
Running 14 tests using 2 workers
  ✓   1 tests/bookings.spec.js › create a booking: returns an id and saves exactly what we sent (1.2s)
  ✓   8 tests/health-auth.spec.js › login with a wrong password is refused (629ms)
  ...
  ✘  13 tests/negative.spec.js › known bug: a booking with missing fields crashes the API (845ms)
  ✘  14 tests/negative.spec.js › known bug: a price sent as text is accepted and saved as null (1.1s)

  14 passed (9.3s)
```

Tests 13 and 14 are marked as expected failures, so their ✘ counts as a pass. If the API ever refuses these requests with a 4xx, they turn red ("Expected to fail, but passed") and tell you that the bug is fixed.

## Folder map

```text
tests/fixtures.js          shared fixtures: login token, a fresh booking per test, cleanup
tests/health-auth.spec.js  health check and login
tests/bookings.spec.js     booking lifecycle
tests/negative.spec.js     no token, fake token, unknown id, 2 known bugs
playwright.config.js       base URL, retries on CI, HTML report
.github/workflows/         api-tests.yml: push to main, pull request, daily
```

## Why I chose this

- **A public practice API.** All the code and data can be public, with no company data.
- **API tests only.** There's no browser to start, so the whole suite takes about 10 seconds with 2 workers.
- **One booking per test, from a fixture.** Tests don't share data, so they run in parallel and in any order.
- **Known bugs stay in the suite as `test.fail`.** They're not hidden or deleted. If the API is fixed, the test tells you.

## Test cases

| # | File | Test case | Expected result |
|---|------|-----------|-----------------|
| 1 | health-auth | Health check | `GET /ping` answers 201 |
| 2 | health-auth | Log in with the demo account | 200 and a token |
| 3 | health-auth | Log in with a wrong password | 200 (see the issues below), "Bad credentials" and no token |
| 4 | bookings | Create a booking | 200, a booking id, data saved exactly as sent |
| 5 | bookings | Get a booking by id | Same data, right field types and date format |
| 6 | bookings | Update a booking (PUT) | All fields replaced, also on a fresh read |
| 7 | bookings | Partial update (PATCH) | Only the sent fields change |
| 8 | bookings | Delete a booking | 201, then the booking answers 404 |
| 9 | negative | Update without a token | 403 and the booking is unchanged |
| 10 | negative | Partial update with a fake token | 403 and the booking is unchanged |
| 11 | negative | Delete without a token | 403 and the booking is still there |
| 12 | negative | Get a booking that does not exist | 404 |
| 13 | negative | Known bug: booking with missing fields | Should be refused with a 4xx, but the API answers 500. Marked as an expected failure |
| 14 | negative | Known bug: price sent as text | Should be refused with a 4xx, but the API answers 200 and saves the price as null. Marked as an expected failure |

## How it is built

- A test that needs a booking gets its own from a fixture (`tests/fixtures.js`). Everything a test creates is deleted afterwards, and the clean-up checks that the delete worked. Tests do not depend on each other or on shared data, so they run in parallel.
- Test data is fake, with a unique last name per booking.
- The login is the public demo login from the Restful Booker docs.
- The practice API resets itself every 10 minutes and forgets every login. If that happens in the middle of a test, the clean-up logs in again. On CI a failed test is also retried once, because the API is shared and sometimes slow. The HTML report is uploaded as an artifact on every run.

## API issues the tests show

- A failed login answers 200 instead of 401 (test 3).
- A delete answers 201 instead of 200 or 204 (test 8).
- A booking with missing fields gives a 500 instead of a 400 (test 13).
- A price sent as text is accepted and saved as null (test 14).

I'm Abhi Mishra, a QA automation engineer open to remote roles. More of my work: [abhii.pages.dev](https://abhii.pages.dev)
