// @ts-check
// Shared test data and fixtures.
// Each test gets fresh data and everything it creates is deleted afterwards,
// so tests never depend on each other or on what other people put in this public API.
const base = require('@playwright/test');

const { expect } = base;

// Public demo login from the Restful Booker docs, not a real account.
const DEMO_LOGIN = { username: 'admin', password: 'password123' };

// Fake booking data. The unique last name makes our bookings easy to spot
// among everyone else's on this shared practice API.
function fakeBooking(overrides = {}) {
  const runId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return {
    firstname: 'Testy',
    lastname: `McTest-${runId}`,
    totalprice: 245,
    depositpaid: true,
    bookingdates: { checkin: '2031-03-10', checkout: '2031-03-14' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

// Update and delete calls need the token as a cookie.
function authHeader(token) {
  return { Cookie: `token=${token}` };
}

// Logs in with the demo account and returns the token.
async function login(request) {
  const response = await request.post('/auth', { data: DEMO_LOGIN });
  await expect(response).toBeOK(); // if it fails, this prints the status and the body
  const { token } = await response.json();
  // This API answers 200 even when a login fails, so only the token proves that it worked.
  expect(token, 'token from the demo login').toEqual(expect.any(String));
  return token;
}

const test = base.test.extend({
  token: async ({ request }, use) => {
    await use(await login(request));
  },

  // A list of booking ids that are deleted after the test.
  cleanup: async ({ request, token }, use) => {
    const ids = [];
    await use(ids);
    for (const id of ids) {
      let response = await request.delete(`/booking/${id}`, { headers: authHeader(token) });
      // This API resets itself every 10 minutes and then forgets every login.
      // If that happens during a test, log in again and try once more.
      if (response.status() === 403) {
        response = await request.delete(`/booking/${id}`, { headers: authHeader(await login(request)) });
      }
      // 201 = deleted, 405 = the test already deleted it. Anything else means a booking was left behind.
      // A soft check notes the failure and goes on, so the other bookings are still deleted.
      expect.soft([201, 405], `delete booking ${id}`).toContain(response.status());
    }
  },

  // A fresh booking for tests that need one to read, change or delete.
  booking: async ({ request, cleanup }, use) => {
    const data = fakeBooking();
    const response = await request.post('/booking', { data });
    await expect(response).toBeOK();
    const { bookingid } = await response.json();
    cleanup.push(bookingid);
    await use({ id: bookingid, data });
  },
});

module.exports = { test, expect, DEMO_LOGIN, fakeBooking, authHeader };
