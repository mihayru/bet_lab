import { test } from '@fixtures';
import type { Bet } from '@features/bets';
import { getSelection } from '@features/events';
import { BetStatus } from '@shared/enums/bet-status.enum';
import { EventResult } from '@shared/enums/event-result.enum';
import { Outcome } from '@shared/enums/outcome.enum';

test.describe('Bet history UI', { tag: ['@ui', '@history'] }, () => {
  test('cash-out of an open bet credits the offer and marks the bet CASHED OUT', async ({
    loggedInPlayer,
    eventService,
    betService,
    historyPage,
  }) => {
    const event = await eventService.createEvent();
    const stake = 10;
    const bet = await betService.placeSingle(
      loggedInPlayer,
      getSelection(event, Outcome.Home),
      stake,
    );
    const balanceAfterBet = loggedInPlayer.wallet.realBalance - stake;
    // Odds have not moved: stake × odds ÷ odds × 0.9.
    const offer = 9;

    await historyPage.open();
    await historyPage.header.realBalanceShouldBe(balanceAfterBet);
    const betRow = historyPage.betRow(bet.id);
    await betRow.statusShouldBe(BetStatus.Open);
    await betRow.cashoutAmountShouldBe(offer);

    await betRow.cashOut();

    await betRow.statusShouldBe(BetStatus.CashedOut);
    await betRow.cashoutShouldNotBeOffered();
    await historyPage.header.realBalanceShouldBe(balanceAfterBet + offer);
  });

  test('status filter lists only bets with that status', async ({
    loggedInPlayer,
    eventService,
    betService,
    historyPage,
  }) => {
    const [openEvent, wonEvent, lostEvent] = await Promise.all([
      eventService.createEvent(),
      eventService.createEvent(),
      eventService.createEvent(),
    ]);
    const openBet = await betService.placeSingle(
      loggedInPlayer,
      getSelection(openEvent, Outcome.Home),
      2,
    );
    const wonBet = await betService.placeSingle(
      loggedInPlayer,
      getSelection(wonEvent, Outcome.Home),
      2,
    );
    const lostBet = await betService.placeSingle(
      loggedInPlayer,
      getSelection(lostEvent, Outcome.Home),
      2,
    );
    await eventService.settleEvent(wonEvent.id, EventResult.Home);
    await eventService.settleEvent(lostEvent.id, EventResult.Away);

    await historyPage.open();
    await historyPage.betsShouldBe([openBet.id, wonBet.id, lostBet.id]);

    await historyPage.filterByStatus(BetStatus.Won);
    await historyPage.betsShouldBe([wonBet.id]);
    await historyPage.betRow(wonBet.id).statusShouldBe(BetStatus.Won);

    await historyPage.filterByStatus(BetStatus.Lost);
    await historyPage.betsShouldBe([lostBet.id]);
    await historyPage.betRow(lostBet.id).statusShouldBe(BetStatus.Lost);

    await historyPage.filterByStatus(BetStatus.Open);
    await historyPage.betsShouldBe([openBet.id]);
    await historyPage.betRow(openBet.id).statusShouldBe(BetStatus.Open);

    await historyPage.filterByStatus(BetStatus.CashedOut);
    await historyPage.shouldBeEmpty();
  });

  test('21 bets are split into a full first page and one bet on the second', async ({
    loggedInPlayer,
    eventService,
    betService,
    historyPage,
  }) => {
    const event = await eventService.createEvent();
    const home = getSelection(event, Outcome.Home);
    const bets: Bet[] = [];
    // Sequential, so creation order is well defined: the oldest bet must land on page 2.
    for (let i = 0; i < 21; i++) {
      bets.push(await betService.placeSingle(loggedInPlayer, home, 2));
    }
    const [oldest, ...newest] = bets;

    await historyPage.open();
    await historyPage.paginationShouldBe(1, 2, 21);
    await historyPage.betsShouldBe(newest.map((bet) => bet.id));
    await historyPage.betRow(oldest.id).shouldNotBeVisible();

    await historyPage.openNextPage();

    await historyPage.paginationShouldBe(2, 2, 21);
    await historyPage.betsShouldBe([oldest.id]);
  });
});
