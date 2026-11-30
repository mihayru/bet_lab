import { expect, test } from '@fixtures';
import { getSelection } from '@features/events';
import { BetStatus } from '@shared/enums/bet-status.enum';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { EventResult } from '@shared/enums/event-result.enum';
import { HttpStatus } from '@shared/enums/http-status.enum';
import { Outcome } from '@shared/enums/outcome.enum';

test.describe('Cash-out API', { tag: ['@api', '@cashout'] }, () => {
  test('cashes out an open bet at 90% of its value when the odds have not moved', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 10);
    expect(placed.cashoutAmount, 'Offer should be 10 × 2.10 ÷ 2.10 × 0.9').toBe(9);

    const cashout = await betsClient.cashOut(player.token, placed.id);

    expect(cashout.status, 'Cash-out should respond 200 OK').toBe(HttpStatus.Ok);
    expect(cashout.data.status, 'The bet should be CASHED_OUT').toBe(BetStatus.CashedOut);
    expect(cashout.data.payout, 'Payout should equal the offer').toBe(9);
    expect(cashout.data.cashoutAmount, 'A cashed-out bet has no offer any more').toBeNull();
    expect(cashout.data.settledAt, 'A cashed-out bet should have settledAt').not.toBeNull();

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'Real balance should be 50 − 10 + 9').toBe(49);
  });

  for (const { newOdds, offer, realBalance } of [
    { newOdds: 1.5, offer: 12.6, realBalance: 52.6 },
    { newOdds: 4.2, offer: 4.5, realBalance: 44.5 },
  ]) {
    test(`the offer follows the current odds: 2.10 → ${newOdds.toFixed(2)} pays ${offer.toFixed(2)}`, async ({
      playerService,
      eventService,
      betService,
      betsClient,
      walletClient,
      testApiClient,
    }) => {
      const player = await playerService.createPlayerWithBalance(50);
      const event = await eventService.createEvent();
      const selection = getSelection(event, Outcome.Home);
      const placed = await betService.placeSingle(player, selection, 10);

      const oddsChange = await testApiClient.updateOdds(selection.id, { odds: newOdds });
      expect(oddsChange.status, 'Odds change should respond 200 OK').toBe(HttpStatus.Ok);

      const open = await betsClient.getBet(player.token, placed.id);
      expect(open.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
      expect(open.data.cashoutAmount, `Offer should be 10 × 2.10 ÷ ${newOdds} × 0.9`).toBe(offer);

      const cashout = await betsClient.cashOut(player.token, placed.id);
      expect(cashout.status, 'Cash-out should respond 200 OK').toBe(HttpStatus.Ok);
      expect(cashout.data.status, 'The bet should be CASHED_OUT').toBe(BetStatus.CashedOut);
      expect(cashout.data.payout, 'Cash-out should pay exactly the offer').toBe(offer);

      const wallet = await walletClient.getWallet(player.token);
      expect(wallet.data.realBalance, 'The offer should be credited to the real balance').toBe(
        realBalance,
      );
    });
  }

  test('cash-out money goes back to real and bonus balance like the stake', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
    bonusClient,
  }) => {
    const player = await playerService.createPlayerWithActiveBonus(5, 20);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 8);
    expect(placed.stakeReal, 'The stake should take all 5 real first').toBe(5);
    expect(placed.stakeBonus, 'The remaining 3 should come from the bonus').toBe(3);

    const cashout = await betsClient.cashOut(player.token, placed.id);
    expect(cashout.status, 'Cash-out should respond 200 OK').toBe(HttpStatus.Ok);
    expect(cashout.data.payout, 'Cash-out should be 8 × 0.9').toBe(7.2);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, '5/8 of 7.20 goes to real, 3/8 to bonus (17 + 2.70)').toEqual({
      currency: 'EUR',
      realBalance: 4.5,
      bonusBalance: 19.7,
      totalBalance: 24.2,
    });

    const bonuses = await bonusClient.getBonuses(player.token);
    expect(bonuses.status, 'Get bonuses should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bonuses.data, 'Cash-out must not count towards the wager').toEqual([player.bonus]);
  });

  test('a bet cannot be cashed out twice', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 10);
    const first = await betsClient.cashOut(player.token, placed.id);
    expect(first.status, 'First cash-out should respond 200 OK').toBe(HttpStatus.Ok);
    const walletAfterCashout = await walletClient.getWallet(player.token);

    const repeat = await betsClient.cashOut(player.token, placed.id);

    expect(repeat.status, 'Repeated cash-out should respond 409 Conflict').toBe(
      HttpStatus.Conflict,
    );
    expect(repeat.error.code, 'Error code should be BET_NOT_OPEN').toBe(ErrorCode.BetNotOpen);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'A rejected cash-out must not pay again').toEqual(walletAfterCashout.data);
  });

  test('a settled bet cannot be cashed out', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 10);
    await eventService.settleEvent(event.id, EventResult.Away);
    const walletAfterSettlement = await walletClient.getWallet(player.token);

    const cashout = await betsClient.cashOut(player.token, placed.id);

    expect(cashout.status, 'Cash-out of a settled bet should respond 409 Conflict').toBe(
      HttpStatus.Conflict,
    );
    expect(cashout.error.code, 'Error code should be BET_NOT_OPEN').toBe(ErrorCode.BetNotOpen);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'A rejected cash-out must not pay anything').toEqual(
      walletAfterSettlement.data,
    );
    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.data.status, 'The bet should stay LOST').toBe(BetStatus.Lost);
  });

  test("a player cannot cash out someone else's bet", async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const owner = await playerService.createPlayerWithBalance(50);
    const intruder = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(owner, getSelection(event, Outcome.Home), 10);

    const cashout = await betsClient.cashOut(intruder.token, placed.id);

    expect(cashout.status, "Cash-out of another player's bet should respond 404 Not Found").toBe(
      HttpStatus.NotFound,
    );
    expect(cashout.error.code, 'Error code should be NOT_FOUND').toBe(ErrorCode.NotFound);

    const bet = await betsClient.getBet(owner.token, placed.id);
    expect(bet.data.status, 'The bet should stay OPEN').toBe(BetStatus.Open);
    const intruderWallet = await walletClient.getWallet(intruder.token);
    expect(intruderWallet.data, 'The intruder must not receive any money').toEqual(intruder.wallet);
  });

  test('settling the event does not touch a cashed-out bet', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 10);
    const cashout = await betsClient.cashOut(player.token, placed.id);
    expect(cashout.status, 'Cash-out should respond 200 OK').toBe(HttpStatus.Ok);

    const settlement = await eventService.settleEvent(event.id, EventResult.Home);

    expect(settlement.settledBetIds, 'A cashed-out bet must not be settled again').not.toContain(
      placed.id,
    );
    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.data.status, 'The bet should stay CASHED_OUT').toBe(BetStatus.CashedOut);
    expect(bet.data.payout, 'The payout should stay the cash-out amount').toBe(9);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'The winning result must not pay a second time').toBe(49);
  });
});
