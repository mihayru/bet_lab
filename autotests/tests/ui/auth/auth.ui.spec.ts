import { test } from '@fixtures';
import { BonusStatus } from '@shared/enums/bonus-status.enum';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { generateCredentials } from '@utils/data-generators';

test.describe('Auth UI', { tag: ['@ui', '@auth'] }, () => {
  test('sign-up opens an empty wallet with the welcome bonus offer', async ({
    registerPage,
    walletPage,
  }) => {
    const { email, password } = generateCredentials();

    await registerPage.open();
    await registerPage.signUp(email, password);

    await walletPage.shouldBeOpened();
    await walletPage.header.userShouldBeLoggedIn(email);
    await walletPage.balancesShouldBe({ real: 0, bonus: 0, total: 0 });
    await walletPage.bonusStatusesShouldBe([BonusStatus.Available]);
  });

  test('login opens the events page with the real balance in the header', async ({
    playerService,
    loginPage,
    eventsPage,
  }) => {
    const player = await playerService.createPlayerWithBalance(42.5);

    await loginPage.open();
    await loginPage.logIn(player.email, player.password);

    await eventsPage.shouldBeOpened();
    await eventsPage.header.userShouldBeLoggedIn(player.email);
    await eventsPage.header.realBalanceShouldBe(42.5);
  });

  test('login with a wrong password shows INVALID_CREDENTIALS and stays on the login page', async ({
    player,
    loginPage,
  }) => {
    await loginPage.open();
    await loginPage.logIn(player.email, `${player.password}x`);

    await loginPage.errorShouldHaveCode(ErrorCode.InvalidCredentials);
    await loginPage.shouldBeOpened();
    await loginPage.header.guestShouldBeShown();
  });
});
