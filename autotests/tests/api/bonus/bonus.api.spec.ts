import { expect, test } from '@fixtures';
import type { Bonus } from '@features/bonus';
import { getSelection } from '@features/events';
import type { Player } from '@features/setup';
import { BonusStatus } from '@shared/enums/bonus-status.enum';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { EventResult } from '@shared/enums/event-result.enum';
import { HttpStatus } from '@shared/enums/http-status.enum';
import { Outcome } from '@shared/enums/outcome.enum';
import { generateCredentials } from '@utils/data-generators';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/** The bonus the player was created with; fails the test early if setup created none. */
function bonusOf(player: Player): Bonus {
  if (!player.bonus) {
    throw Error(`Player ${player.email} was created without a bonus`);
  }
  return player.bonus;
}

test.describe('Bonus API', { tag: ['@api', '@bonus'] }, () => {
  test('a newly registered player gets one available welcome offer', async ({
    authClient,
    bonusClient,
    walletClient,
  }) => {
    const registration = await authClient.register(generateCredentials());
    const { token } = registration.data;

    const bonuses = await bonusClient.getBonuses(token);

    expect(bonuses.status, 'Get bonuses should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bonuses.data, 'There should be exactly one not yet activated welcome offer').toEqual([
      {
        id: expect.any(Number),
        type: 'WELCOME',
        status: BonusStatus.Available,
        amount: 20,
        wagerMultiplier: 5,
        wagerRequirement: 100,
        wagerProgress: 0,
        activatedAt: null,
        expiresAt: null,
      },
    ]);

    const wallet = await walletClient.getWallet(token);
    expect(wallet.data.bonusBalance, 'An offer does not credit the bonus balance').toBe(0);
  });

  test('opting in activates the bonus for 7 days and credits the bonus balance', async ({
    playerService,
    bonusClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayer({
      realBalance: 10,
      bonus: { status: BonusStatus.Available },
    });

    const optIn = await bonusClient.optIn(player.token, bonusOf(player).id);

    expect(optIn.status, 'Opt-in should respond 200 OK').toBe(HttpStatus.Ok);
    expect(optIn.data.status, 'The bonus should become ACTIVE').toBe(BonusStatus.Active);
    expect(optIn.data.activatedAt, 'Opt-in should set activatedAt').not.toBeNull();
    expect(optIn.data.expiresAt, 'Opt-in should set expiresAt').not.toBeNull();
    expect(
      Date.parse(optIn.data.expiresAt ?? '') - Date.parse(optIn.data.activatedAt ?? ''),
      'The bonus should expire exactly 7 days after activation',
    ).toBe(SEVEN_DAYS_MS);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Opt-in should add 20 to the bonus balance only').toEqual({
      currency: 'EUR',
      realBalance: 10,
      bonusBalance: 20,
      totalBalance: 30,
    });
  });

  test('opting in to an already active bonus is rejected', async ({
    playerService,
    bonusClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithActiveBonus(10);

    const optIn = await bonusClient.optIn(player.token, bonusOf(player).id);

    expect(optIn.status, 'Repeated opt-in should respond 409 Conflict').toBe(HttpStatus.Conflict);
    expect(optIn.error.code, 'Error code should be BONUS_NOT_AVAILABLE').toBe(
      ErrorCode.BonusNotAvailable,
    );

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'A rejected opt-in must not credit the bonus again').toEqual(player.wallet);
  });

  test('opting out of an active bonus forfeits the bonus balance', async ({
    playerService,
    bonusClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithActiveBonus(10);

    const optOut = await bonusClient.optOut(player.token, bonusOf(player).id);

    expect(optOut.status, 'Opt-out should respond 200 OK').toBe(HttpStatus.Ok);
    expect(optOut.data.status, 'The bonus should become FORFEITED').toBe(BonusStatus.Forfeited);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Opt-out should burn the bonus balance and keep the real one').toEqual({
      currency: 'EUR',
      realBalance: 10,
      bonusBalance: 0,
      totalBalance: 10,
    });
  });

  test('completing the wager turns the bonus balance into real money', async ({
    playerService,
    eventService,
    betService,
    bonusClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayer({
      realBalance: 10,
      bonus: { status: BonusStatus.Active, amount: 20, wagerProgress: 95 },
    });
    const event = await eventService.createEvent();
    await betService.placeSingle(player, getSelection(event, Outcome.Home), 5);

    await eventService.settleEvent(event.id, EventResult.Away);

    const bonuses = await bonusClient.getBonuses(player.token);
    expect(bonuses.status, 'Get bonuses should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bonuses.data, 'The 5 EUR stake should complete the 100 EUR wager').toEqual([
      { ...bonusOf(player), status: BonusStatus.Completed, wagerProgress: 100 },
    ]);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'The 20 EUR bonus balance should move to the real balance').toEqual({
      currency: 'EUR',
      realBalance: 25,
      bonusBalance: 0,
      totalBalance: 25,
    });

    const withdrawal = await walletClient.withdraw(player.token, { amount: 25 });
    expect(withdrawal.status, 'Withdrawal after a completed wager should respond 200 OK').toBe(
      HttpStatus.Ok,
    );
    expect(withdrawal.data.realBalance, 'The whole real balance should be withdrawn').toBe(0);
  });

  test('an expired bonus is marked EXPIRED and its balance is burned', async ({
    playerService,
    bonusClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayer({
      realBalance: 10,
      bonus: { status: BonusStatus.Active, expiresInHours: -1 },
    });

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.status, 'Get wallet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(wallet.data, 'The expired bonus balance should be gone, real money kept').toEqual({
      currency: 'EUR',
      realBalance: 10,
      bonusBalance: 0,
      totalBalance: 10,
    });

    const bonuses = await bonusClient.getBonuses(player.token);
    expect(bonuses.status, 'Get bonuses should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bonuses.data, 'The bonus should be EXPIRED').toEqual([
      { ...bonusOf(player), status: BonusStatus.Expired },
    ]);
  });
});
