import { expect, test } from '@fixtures';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { HttpStatus } from '@shared/enums/http-status.enum';
import { generateCredentials, generatePassword } from '@utils/data-generators';

test.describe('Auth API', { tag: ['@api', '@auth'] }, () => {
  test('registers a new player and returns a working session token', async ({ authClient }) => {
    const credentials = generateCredentials();

    const registration = await authClient.register(credentials);

    expect(registration.status, 'Registration should respond 201 Created').toBe(HttpStatus.Created);
    expect(registration.data.user.email, 'Response should contain the registered email').toBe(
      credentials.email,
    );

    const me = await authClient.getMe(registration.data.token);
    expect(me.status, 'The issued token should authenticate /api/auth/me').toBe(HttpStatus.Ok);
    expect(me.data, '/api/auth/me should return the registered user').toEqual(
      registration.data.user,
    );
  });

  test('logs in an existing player with valid credentials', async ({ authClient, player }) => {
    const login = await authClient.login({ email: player.email, password: player.password });

    expect(login.status, 'Login should respond 200 OK').toBe(HttpStatus.Ok);
    expect(login.data.user.id, 'Login should return the same player').toBe(player.id);
    expect(login.data.user.email, 'Login should return the player email').toBe(player.email);
  });

  test('rejects registration with an already registered email, case-insensitively', async ({
    authClient,
    player,
  }) => {
    const duplicate = await authClient.register({
      email: player.email.toUpperCase(),
      password: generatePassword(),
    });

    expect(duplicate.status, 'Duplicate registration should respond 409 Conflict').toBe(
      HttpStatus.Conflict,
    );
    expect(duplicate.error.code, 'Error code should explain the email is taken').toBe(
      ErrorCode.EmailTaken,
    );
  });

  test('rejects login with a wrong password', async ({ authClient, player }) => {
    const login = await authClient.login({ email: player.email, password: `${player.password}x` });

    expect(login.status, 'Wrong password should respond 401 Unauthorized').toBe(
      HttpStatus.Unauthorized,
    );
    expect(login.error.code, 'Error code should be INVALID_CREDENTIALS').toBe(
      ErrorCode.InvalidCredentials,
    );
  });
});
