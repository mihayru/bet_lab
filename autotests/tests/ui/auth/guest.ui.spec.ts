import { test } from '@fixtures';
import { Outcome } from '@shared/enums/outcome.enum';

test.describe('Guest UI', { tag: ['@ui', '@auth'] }, () => {
  test('wallet and history ask a guest to log in', async ({ walletPage, historyPage }) => {
    await walletPage.navigate();
    await walletPage.loginShouldBeRequired();

    await historyPage.navigate();
    await historyPage.loginShouldBeRequired();
  });

  test('bet slip asks a guest to log in instead of placing a bet', async ({
    eventService,
    eventsPage,
  }) => {
    const event = await eventService.createEvent();

    await eventsPage.open();
    await eventsPage.header.guestShouldBeShown();
    await eventsPage.selectOutcome(event.id, Outcome.Home);

    await eventsPage.betSlip.selectionCountShouldBe(1);
    await eventsPage.betSlip.loginPromptShouldBeShown();
  });
});
