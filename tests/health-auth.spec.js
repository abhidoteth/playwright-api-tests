// @ts-check
const { test, expect, DEMO_LOGIN } = require('./fixtures');

// The other tests still run when this one fails. But look at it first: if it is red, the API itself
// is probably down, and the other red tests in the same run are not bugs.
test('health check: GET /ping answers 201', async ({ request }) => {
  const response = await request.get('/ping');

  // The Restful Booker docs say a healthy API answers 201 Created here.
  expect(response.status()).toBe(201);
});

test('login with the demo account returns a token', async ({ request }) => {
  const response = await request.post('/auth', { data: DEMO_LOGIN });

  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.token).toEqual(expect.any(String));
  expect(body.token.length).toBeGreaterThan(0);
});

test('login with a wrong password is refused', async ({ request }) => {
  const response = await request.post('/auth', {
    data: { ...DEMO_LOGIN, password: 'not-the-right-one' },
  });

  // This API answers 200 even when the login fails. 401 is the usual code, so the README lists it
  // as an issue, and this check tells us when it changes.
  expect(response.status()).toBe(200);
  // The body is what proves that the login was refused: a reason and no token.
  expect(await response.json()).toEqual({ reason: 'Bad credentials' });
});
