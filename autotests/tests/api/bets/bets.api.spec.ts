import { expect, test } from '@fixtures';
import type { PlaceBetRequest } from '@features/bets';
import { getSelection, type Selection } from '@features/events';
import { BetStatus } from '@shared/enums/bet-status.enum';
import { BetType } from '@shared/enums/bet-type.enum';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { EventResult } from '@shared/enums/event-result.enum';
import { HttpStatus } from '@shared/enums/http-status.enum';
import { Outcome } from '@shared/enums/outcome.enum';
import { SelectionResult } from '@shared/enums/selection-result.enum';

/** A bet slip at the odds the player currently sees. */
function slip(type: BetType, stake: number, selections: Selection[]): PlaceBetRequest {
  return { type, stake, selections: selections.map(({ id, odds }) => ({ selectionId: id, odds })) };
}

test.describe('Bets API', { tag: ['@api', '@bets'] }, () => {
  test('single bet on real money is placed and debited from the real balance', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const home = getSelection(event, Outcome.Home);

    const placed = await betsClient.placeBet(player.token, slip(BetType.Single, 10, [home]));

    expect(placed.status, 'Placing a single should respond 201 Created').toBe(HttpStatus.Created);
    expect(placed.data, 'Single bet should be open and funded by real money only').toMatchObject({
      type: BetType.Single,
      status: BetStatus.Open,
      stake: 10,
      stakeReal: 10,
      stakeBonus: 0,
      totalOdds: 2.1,
      potentialPayout: 21,
      payout: null,
      settledAt: null,
    });
    expect(placed.data.legs, 'Single bet should have one pending leg on HOME').toEqual([
      {
        selectionId: home.id,
        eventId: event.id,
        eventName: event.name,
        outcome: Outcome.Home,
        odds: 2.1,
        result: SelectionResult.Pending,
      },
    ]);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'Real balance should drop by the stake').toBe(40);
    expect(wallet.data.bonusBalance, 'Bonus balance should stay untouched').toBe(0);
  });

  test('multi of two events multiplies the odds, rounded to two decimals', async ({
    betsClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const first = await eventService.createEvent();
    const second = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Multi, 10, [
        getSelection(first, Outcome.Home),
        getSelection(second, Outcome.Draw),
      ]),
    );

    expect(placed.status, 'Placing a multi should respond 201 Created').toBe(HttpStatus.Created);
    expect(placed.data.type, 'Bet type should be MULTI').toBe(BetType.Multi);
    expect(placed.data.totalOdds, 'Total odds should be 2.10 × 3.40 = 7.14').toBe(7.14);
    expect(placed.data.potentialPayout, 'Potential payout should be 10 × 7.14').toBe(71.4);
    expect(
      placed.data.legs.map((leg) => leg.eventId),
      'Multi should have one leg per event, in slip order',
    ).toEqual([first.id, second.id]);
  });

  test('stake is debited from real money first, the rest from bonus money', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithActiveBonus(5, 20);
    const event = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Single, 8, [getSelection(event, Outcome.Home)]),
    );

    expect(placed.status, 'Mixed-funds bet should respond 201 Created').toBe(HttpStatus.Created);
    expect(placed.data.stakeReal, 'All 5 EUR of real money should be used first').toBe(5);
    expect(placed.data.stakeBonus, 'The remaining 3 EUR should come from bonus money').toBe(3);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Wallet should have 0 real and 17 bonus left').toEqual({
      currency: 'EUR',
      realBalance: 0,
      bonusBalance: 17,
      totalBalance: 17,
    });
  });

  test('stake of exactly the minimum 1.00 is accepted', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(10);
    const event = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Single, 1, [getSelection(event, Outcome.Home)]),
    );

    expect(placed.status, 'Minimum stake is inclusive and should respond 201 Created').toBe(
      HttpStatus.Created,
    );
    expect(placed.data.stake, 'Bet should keep the 1.00 stake').toBe(1);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data.realBalance, 'Real balance should drop by 1.00').toBe(9);
  });

  test('stake below the minimum is rejected and the balance stays the same', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(10);
    const event = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Single, 0.99, [getSelection(event, Outcome.Home)]),
    );

    expect(placed.status, 'Stake 0.99 should respond 400 Bad Request').toBe(HttpStatus.BadRequest);
    expect(placed.error.code, 'Error code should be STAKE_BELOW_MIN').toBe(ErrorCode.StakeBelowMin);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Rejected bet must not touch the wallet').toEqual(player.wallet);
  });

  test('stake of exactly the maximum 1000.00 is accepted', async ({
    betsClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(1500);
    const event = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Single, 1000, [getSelection(event, Outcome.Home)]),
    );

    expect(placed.status, 'Maximum stake is inclusive and should respond 201 Created').toBe(
      HttpStatus.Created,
    );
    expect(placed.data.stake, 'Bet should keep the 1000.00 stake').toBe(1000);
  });

  test('stake above the maximum is rejected', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(1500);
    const event = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Single, 1000.01, [getSelection(event, Outcome.Home)]),
    );

    expect(placed.status, 'Stake 1000.01 should respond 400 Bad Request').toBe(
      HttpStatus.BadRequest,
    );
    expect(placed.error.code, 'Error code should be STAKE_ABOVE_MAX').toBe(ErrorCode.StakeAboveMax);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Rejected bet must not touch the wallet').toEqual(player.wallet);
  });

  test('bet larger than the balance is rejected without a trace', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(5);
    const event = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Single, 5.01, [getSelection(event, Outcome.Home)]),
    );

    expect(placed.status, 'Insufficient funds should respond 400 Bad Request').toBe(
      HttpStatus.BadRequest,
    );
    expect(placed.error.code, 'Error code should be INSUFFICIENT_FUNDS').toBe(
      ErrorCode.InsufficientFunds,
    );

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Rejected bet must not touch the wallet').toEqual(player.wallet);

    const history = await betsClient.getHistory(player.token);
    expect(history.data.total, 'Rejected bet must not appear in the history').toBe(0);
  });

  test('odds changed after the player saw them are rejected with the new price', async ({
    betsClient,
    eventsClient,
    walletClient,
    testApiClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const { id: eventId } = await eventService.createEvent();
    const seen = getSelection((await eventsClient.getEvent(eventId)).data, Outcome.Home);

    const moved = await testApiClient.updateOdds(seen.id, { odds: 2.5 });
    expect(moved.data.odds, 'Setup: HOME odds should move to 2.50').toBe(2.5);

    const placed = await betsClient.placeBet(player.token, slip(BetType.Single, 10, [seen]));

    expect(placed.status, 'Stale odds should respond 409 Conflict').toBe(HttpStatus.Conflict);
    expect(placed.error.code, 'Error code should be ODDS_CHANGED').toBe(ErrorCode.OddsChanged);
    expect(placed.error.details, 'Details should name the selection, old and new odds').toEqual({
      selectionId: seen.id,
      requestedOdds: 2.1,
      currentOdds: 2.5,
    });

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Rejected bet must not touch the wallet').toEqual(player.wallet);
  });

  test('multi with two outcomes of the same event is rejected', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Multi, 10, [
        getSelection(event, Outcome.Home),
        getSelection(event, Outcome.Draw),
      ]),
    );

    expect(placed.status, 'Same-event multi should respond 400 Bad Request').toBe(
      HttpStatus.BadRequest,
    );
    expect(placed.error.code, 'Error code should be SELECTIONS_FROM_SAME_EVENT').toBe(
      ErrorCode.SelectionsFromSameEvent,
    );

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Rejected bet must not touch the wallet').toEqual(player.wallet);
  });

  test('bet on an already settled event is rejected', async ({
    betsClient,
    walletClient,
    playerService,
    eventService,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    await eventService.settleEvent(event.id, EventResult.Home);

    const placed = await betsClient.placeBet(
      player.token,
      slip(BetType.Single, 10, [getSelection(event, Outcome.Home)]),
    );

    expect(placed.status, 'Bet on a settled event should respond 400 Bad Request').toBe(
      HttpStatus.BadRequest,
    );
    expect(placed.error.code, 'Error code should be EVENT_NOT_OPEN').toBe(ErrorCode.EventNotOpen);

    const wallet = await walletClient.getWallet(player.token);
    expect(wallet.data, 'Rejected bet must not touch the wallet').toEqual(player.wallet);
  });

  test("player can read their own bet but not someone else's", async ({
    betsClient,
    playerService,
    eventService,
    betService,
  }) => {
    const owner = await playerService.createPlayerWithBalance(50);
    const stranger = await playerService.createPlayerWithBalance(50);
    const event = await eventService.createEvent();
    const bet = await betService.placeSingle(owner, getSelection(event, Outcome.Home), 10);

    const own = await betsClient.getBet(owner.token, bet.id);
    expect(own.status, 'Reading own bet should respond 200 OK').toBe(HttpStatus.Ok);
    expect(own.data, 'GET /api/bets/:id should return the placed bet').toEqual(bet);

    const foreign = await betsClient.getBet(stranger.token, bet.id);
    expect(foreign.status, "Reading someone else's bet should respond 404 Not Found").toBe(
      HttpStatus.NotFound,
    );
    expect(foreign.error.code, 'Error code should be NOT_FOUND').toBe(ErrorCode.NotFound);
  });
});
