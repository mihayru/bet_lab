import { expect, test } from '@fixtures';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { HttpStatus } from '@shared/enums/http-status.enum';

test.describe('Wallet API', { tag: ['@api', '@wallet'] }, () => {
  test('deposit is credited to the real balance', async ({ walletClient, playerService }) => {
    const player = await playerService.createPlayerWithBalance(10);

    const deposit = await walletClient.deposit(player.token, { amount: 25.5 });

    expect(deposit.status, 'Deposit should respond 200 OK').toBe(HttpStatus.Ok);
    expect(deposit.data, 'Deposit should increase only the real balance').toEqual({
      currency: 'EUR',
      realBalance: 35.5,
      bonusBalance: 0,
      totalBalance: 35.5,
    });

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'Deposited money should persist').toBe(35.5);
  });

  test('withdrawal is debited from the real balance', async ({ walletClient, playerService }) => {
    const player = await playerService.createPlayerWithBalance(50);

    const withdrawal = await walletClient.withdraw(player.token, { amount: 20 });

    expect(withdrawal.status, 'Withdrawal should respond 200 OK').toBe(HttpStatus.Ok);
    expect(withdrawal.data.realBalance, 'Real balance should drop by the withdrawn amount').toBe(
      30,
    );
    expect(withdrawal.data.totalBalance, 'Total balance should match the real balance').toBe(30);
  });

  test('withdrawal is blocked while the bonus wager is not completed', async ({
    walletClient,
    playerService,
  }) => {
    const player = await playerService.createPlayerWithActiveBonus(50, 20);

    const withdrawal = await walletClient.withdraw(player.token, { amount: 10 });

    expect(withdrawal.status, 'Blocked withdrawal should respond 400 Bad Request').toBe(
      HttpStatus.BadRequest,
    );
    expect(withdrawal.error.code, 'Error code should point at the pending wager').toBe(
      ErrorCode.WithdrawalBlockedByWager,
    );

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Balances must stay untouched after a blocked withdrawal').toEqual(
      player.wallet,
    );
  });
});
