import { test } from '@fixtures';

test.describe('Wallet UI', { tag: ['@ui', '@wallet'] }, () => {
  test('deposit increases the real balance on the page and in the header', async ({
    loggedInPlayer,
    walletPage,
  }) => {
    const deposit = 25.5;
    const expectedReal = loggedInPlayer.wallet.realBalance + deposit;

    await walletPage.open();
    await walletPage.deposit(deposit);

    await walletPage.successMessageShouldBe('Deposit successful');
    await walletPage.balancesShouldBe({ real: expectedReal, bonus: 0, total: expectedReal });
    await walletPage.header.realBalanceShouldBe(expectedReal);
  });
});
