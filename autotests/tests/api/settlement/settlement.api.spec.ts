import { expect, test } from '@fixtures';
import { getSelection } from '@features/events';
import { BetStatus } from '@shared/enums/bet-status.enum';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { EventResult } from '@shared/enums/event-result.enum';
import { HttpStatus } from '@shared/enums/http-status.enum';
import { Outcome } from '@shared/enums/outcome.enum';

test.describe('Settlement API', { tag: ['@api', '@settlement'] }, () => {
  test('a winning single pays stake × odds to the real balance', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 10);

    const settlement = await eventService.settleEvent(event.id, EventResult.Home);
    expect(settlement.settledBetIds, 'Settlement should report the bet as settled').toContain(
      placed.id,
    );

    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bet.data.status, 'The bet should be WON').toBe(BetStatus.Won);
    expect(bet.data.payout, 'Payout should be 10 × 2.10').toBe(21);
    expect(bet.data.settledAt, 'A settled bet should have settledAt').not.toBeNull();

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'Real balance should be 50 − 10 + 21').toBe(61);
  });

  test('a losing single pays nothing', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 10);

    const settlement = await eventService.settleEvent(event.id, EventResult.Away);
    expect(settlement.settledBetIds, 'Settlement should report the bet as settled').toContain(
      placed.id,
    );

    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bet.data.status, 'The bet should be LOST').toBe(BetStatus.Lost);
    expect(bet.data.payout, 'A lost bet should pay 0').toBe(0);
    expect(bet.data.settledAt, 'A settled bet should have settledAt').not.toBeNull();

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'Real balance should stay at 50 − 10').toBe(40);
  });

  test('a voided event refunds the stake and does not count towards the wager', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
    bonusClient,
  }) => {
    const player = await playerService.createPlayerWithActiveBonus(50);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 10);

    const settlement = await eventService.settleEvent(event.id, EventResult.Void);
    expect(settlement.settledBetIds, 'Settlement should report the bet as settled').toContain(
      placed.id,
    );

    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bet.data.status, 'The bet should be VOID').toBe(BetStatus.Void);
    expect(bet.data.payout, 'A void bet should refund the stake').toBe(10);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'The refund should restore the balances').toEqual(player.wallet);

    const bonuses = await bonusClient.getBonuses(player.token);
    expect(bonuses.status, 'Get bonuses should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bonuses.data, 'A refunded stake must not change the wager progress').toEqual([
      player.bonus,
    ]);
  });

  test('a multi is lost as soon as one leg loses, without waiting for the others', async ({
    playerService,
    eventService,
    betService,
    betsClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const first = await eventService.createEvent();
    const second = await eventService.createEvent();
    const placed = await betService.placeMulti(
      player,
      [getSelection(first, Outcome.Home), getSelection(second, Outcome.Draw)],
      10,
    );

    const settlement = await eventService.settleEvent(first.id, EventResult.Away);
    expect(
      settlement.settledBetIds,
      'The multi should be settled by its first losing leg',
    ).toContain(placed.id);

    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bet.data.status, 'The multi should be LOST').toBe(BetStatus.Lost);
    expect(bet.data.payout, 'A lost multi should pay 0').toBe(0);
  });

  test('a multi stays open until every leg is resulted and then pays the product of odds', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const first = await eventService.createEvent();
    const second = await eventService.createEvent();
    const placed = await betService.placeMulti(
      player,
      [getSelection(first, Outcome.Home), getSelection(second, Outcome.Draw)],
      10,
    );

    const firstSettlement = await eventService.settleEvent(first.id, EventResult.Home);
    expect(
      firstSettlement.settledBetIds,
      'A multi with a pending leg should not be settled',
    ).not.toContain(placed.id);

    const pending = await betsClient.getBet(player.token, placed.id);
    expect(pending.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(pending.data.status, 'The multi should still be OPEN').toBe(BetStatus.Open);
    expect(pending.data.payout, 'An open bet has no payout yet').toBeNull();

    const secondSettlement = await eventService.settleEvent(second.id, EventResult.Draw);
    expect(secondSettlement.settledBetIds, 'The multi should be settled by its last leg').toContain(
      placed.id,
    );

    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.data.status, 'The multi should be WON').toBe(BetStatus.Won);
    expect(bet.data.payout, 'Payout should be 10 × 2.10 × 3.40').toBe(71.4);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'Real balance should be 50 − 10 + 71.40').toBe(111.4);
  });

  test('a void leg in a multi counts as odds 1.0', async ({
    playerService,
    eventService,
    betService,
    betsClient,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const voided = await eventService.createEvent();
    const won = await eventService.createEvent();
    const placed = await betService.placeMulti(
      player,
      [getSelection(voided, Outcome.Draw), getSelection(won, Outcome.Home)],
      10,
    );

    const voidSettlement = await eventService.settleEvent(voided.id, EventResult.Void);
    expect(
      voidSettlement.settledBetIds,
      'A void leg must not settle a multi whose other leg is pending',
    ).not.toContain(placed.id);

    const winSettlement = await eventService.settleEvent(won.id, EventResult.Home);
    expect(winSettlement.settledBetIds, 'The multi should be settled by its last leg').toContain(
      placed.id,
    );

    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bet.data.status, 'A multi with a void leg and a won leg should be WON').toBe(
      BetStatus.Won,
    );
    expect(bet.data.payout, 'Payout should be 10 × 1.0 × 2.10').toBe(21);
  });

  test('the payout is split between real and bonus balance like the stake', async ({
    playerService,
    eventService,
    betService,
    betsClient,
    walletClient,
  }) => {
    const player = await playerService.createPlayerWithActiveBonus(5, 20);
    const event = await eventService.createEvent();
    const placed = await betService.placeSingle(player, getSelection(event, Outcome.Home), 8);
    expect(placed.stakeReal, 'The stake should take all 5 real first').toBe(5);
    expect(placed.stakeBonus, 'The remaining 3 should come from the bonus').toBe(3);

    await eventService.settleEvent(event.id, EventResult.Home);

    const bet = await betsClient.getBet(player.token, placed.id);
    expect(bet.status, 'Get bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(bet.data.status, 'The bet should be WON').toBe(BetStatus.Won);
    expect(bet.data.payout, 'Payout should be 8 × 2.10').toBe(16.8);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, '5/8 of 16.80 goes to real, 3/8 to bonus (17 + 6.30)').toEqual({
      currency: 'EUR',
      realBalance: 10.5,
      bonusBalance: 23.3,
      totalBalance: 33.8,
    });
  });

  test('an event cannot be settled twice', async ({
    eventService,
    testApiClient,
    eventsClient,
  }) => {
    const event = await eventService.createEvent();
    await eventService.settleEvent(event.id, EventResult.Home);

    const repeat = await testApiClient.settleEvent(event.id, { result: EventResult.Away });

    expect(repeat.status, 'Repeated settlement should respond 409 Conflict').toBe(
      HttpStatus.Conflict,
    );
    expect(repeat.error.code, 'Error code should be EVENT_ALREADY_SETTLED').toBe(
      ErrorCode.EventAlreadySettled,
    );

    const settled = await eventsClient.getEvent(event.id);
    expect(settled.data.result, 'The first result must stay in place').toBe(EventResult.Home);
  });
});
