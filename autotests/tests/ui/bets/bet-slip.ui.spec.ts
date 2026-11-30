import { expect, test } from '@fixtures';
import { getSelection } from '@features/events';
import { BetStatus } from '@shared/enums/bet-status.enum';
import { BetType } from '@shared/enums/bet-type.enum';
import { ErrorCode } from '@shared/enums/error-code.enum';
import { Outcome } from '@shared/enums/outcome.enum';

test.describe('Bet slip UI', { tag: ['@ui', '@bets'] }, () => {
  test('single bet: slip details, payout, balance and history', async ({
    loggedInPlayer,
    eventService,
    eventsPage,
    historyPage,
  }) => {
    const event = await eventService.createEvent({ odds: { home: 2.1, draw: 3.4, away: 3.2 } });
    const home = getSelection(event, Outcome.Home);
    const stake = 5;

    await eventsPage.open();
    await eventsPage.selectOutcome(event.id, Outcome.Home);

    const { betSlip } = eventsPage;
    await betSlip.selectionCountShouldBe(1);
    await betSlip.selectionShouldBe(event.id, {
      eventName: event.name,
      outcome: Outcome.Home,
      odds: home.odds,
    });
    await betSlip.betTypeShouldBe(BetType.Single);
    await betSlip.totalOddsShouldBe(home.odds);

    await betSlip.enterStake(stake);
    await betSlip.potentialPayoutShouldBe(stake * home.odds);
    await betSlip.clickPlaceBet();

    await betSlip.successShouldBeShown();
    await eventsPage.header.realBalanceShouldBe(loggedInPlayer.wallet.realBalance - stake);
    const betId = await betSlip.getPlacedBetId();

    await historyPage.open();
    const betRow = historyPage.betRow(betId);
    await betRow.statusShouldBe(BetStatus.Open);
    await betRow.stakeShouldBe(stake);
  });

  test('multi: total odds are the product, a second pick of an event replaces the first', async ({
    loggedInPlayer,
    eventService,
    eventsPage,
  }) => {
    const first = await eventService.createEvent({ odds: { home: 2.1, draw: 3.4, away: 3.2 } });
    const second = await eventService.createEvent({ odds: { home: 1.5, draw: 3.8, away: 5.5 } });
    const firstHome = getSelection(first, Outcome.Home);
    const secondHome = getSelection(second, Outcome.Home);
    const secondDraw = getSelection(second, Outcome.Draw);
    const { betSlip } = eventsPage;

    await eventsPage.open();
    await eventsPage.selectOutcome(first.id, Outcome.Home);
    await eventsPage.selectOutcome(second.id, Outcome.Home);

    await betSlip.selectionCountShouldBe(2);
    await betSlip.betTypeShouldBe(BetType.Multi, 2);
    await betSlip.totalOddsShouldBe(firstHome.odds * secondHome.odds);

    await eventsPage.selectOutcome(second.id, Outcome.Draw);

    await eventsPage.eventCard(second.id).outcomeShouldNotBeSelected(Outcome.Home);
    await betSlip.selectionCountShouldBe(2);
    await betSlip.selectionShouldBe(second.id, {
      eventName: second.name,
      outcome: Outcome.Draw,
      odds: secondDraw.odds,
    });
    await betSlip.betTypeShouldBe(BetType.Multi, 2);
    await betSlip.totalOddsShouldBe(firstHome.odds * secondDraw.odds);

    await betSlip.placeBet(2);

    await betSlip.successShouldBeShown();
    await betSlip.shouldBeEmpty();
    await eventsPage.header.realBalanceShouldBe(loggedInPlayer.wallet.realBalance - 2);
  });

  test('odds changed after the page loaded: ODDS_CHANGED and the balance is untouched', async ({
    loggedInPlayer,
    eventService,
    testApiClient,
    walletClient,
    eventsPage,
  }) => {
    const event = await eventService.createEvent({ odds: { home: 2.1, draw: 3.4, away: 3.2 } });
    const home = getSelection(event, Outcome.Home);

    await eventsPage.open();
    await eventsPage.selectOutcome(event.id, Outcome.Home);
    const update = await testApiClient.updateOdds(home.id, { odds: 2.5 });
    expect(update.data.odds, 'Odds should be updated through the test API').toBe(2.5);

    await eventsPage.betSlip.placeBet(5);

    await eventsPage.betSlip.errorShouldHaveCode(ErrorCode.OddsChanged);
    await eventsPage.header.realBalanceShouldBe(loggedInPlayer.wallet.realBalance);
    const wallet = await walletClient.getWallet(loggedInPlayer.token);
    expect(wallet.data, 'A rejected bet must not debit the wallet').toEqual(loggedInPlayer.wallet);
  });
});
