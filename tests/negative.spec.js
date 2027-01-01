// @ts-check
const { test, expect, fakeBooking, authHeader } = require('./fixtures');

// Things the API must refuse: changes without a valid login, ids that do not exist and bad input.
// These matter as much as the happy path.

test('update without a token is refused (403) and nothing changes', async ({ request, booking }) => {
  const response = await request.put(`/booking/${booking.id}`, {
    data: fakeBooking({ firstname: 'Changed' }),
  });

  expect(response.status()).toBe(403);

  // A 403 alone is not enough: make sure the booking really stayed the same.
  const saved = await request.get(`/booking/${booking.id}`);
  expect(await saved.json()).toEqual(booking.data);
});

test('partial update with a fake token is refused (403) and nothing changes', async ({ request, booking }) => {
  // Checks that the API validates the token, not just that one is there.
  const response = await request.patch(`/booking/${booking.id}`, {
    data: { firstname: 'Changed' },
    headers: authHeader('not-a-real-token'),
  });

  expect(response.status()).toBe(403);

  const saved = await request.get(`/booking/${booking.id}`);
  expect(await saved.json()).toEqual(booking.data);
});

test('delete without a token is refused (403) and the booking stays', async ({ request, booking }) => {
  const response = await request.delete(`/booking/${booking.id}`);

  expect(response.status()).toBe(403);

  const stillThere = await request.get(`/booking/${booking.id}`);
  expect(stillThere.status()).toBe(200);
});

test('get a booking that does not exist returns 404', async ({ request }) => {
  // Ids start at 1, count up and are reset often, so this one is never used.
  const response = await request.get('/booking/999999999');

  expect(response.status()).toBe(404);
});

// The last two tests are about bugs that are still open in this API. The right answer would be a 4xx
// ("your request is wrong"). In each test only the last line may fail: test.fail() marks it as expected.
// So the run stays green while the bug is open, and turns red once it is fixed ("Expected to fail, but
// passed"). Then test.fail() can go. Every check above test.fail() is a normal one: an API that is down,
// or that goes wrong in a new way, must not look like the bug we know.

test('known bug: a booking with missing fields crashes the API', async ({ request, cleanup }) => {
  const response = await request.post('/booking', { data: { firstname: 'Only a first name' } });
  // Should the API ever accept it, don't leave the booking behind.
  if (response.status() === 200) cleanup.push((await response.json()).bookingid);
  // At least it is not accepted.
  expect(response.status()).toBeGreaterThanOrEqual(400);

  test.fail(true, 'open bug: the API answers 500 instead of a 4xx');
  expect(response.status()).toBeLessThan(500);
});

test('known bug: a price sent as text is accepted and saved as null', async ({ request, cleanup }) => {
  const response = await request.post('/booking', {
    data: fakeBooking({ totalprice: 'two hundred' }),
  });
  if (response.status() === 200) {
    const { bookingid, booking } = await response.json();
    cleanup.push(bookingid); // the bug creates a real booking, so delete it after the test
    expect(booking.totalprice).toBeNull(); // still the same bug: the price is lost
  }
  // At least it does not crash.
  expect(response.status()).toBeLessThan(500);

  test.fail(true, 'open bug: the API answers 200 instead of a 4xx');
  expect(response.status()).toBeGreaterThanOrEqual(400);
});
