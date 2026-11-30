import { expect, test } from '@fixtures';
import type { Bet } from '@features/bets';
import { getSelection } from '@features/events';
import { BetStatus } from '@shared/enums/bet-status.enum';
import { EventResult } from '@shared/enums/event-result.enum';
import { HttpStatus } from '@shared/enums/http-status.enum';
import { Outcome } from '@shared/enums/outcome.enum';

const PAGE_SIZE = 20;

function ids(bets: Bet[]): number[] {
  return bets.map((bet) => bet.id);
}

test.describe('Bet history API', { tag: ['@api', '@history'] }, () => {
  test('new player has an empty history', async ({ betsClient, player }) => {
    const history = await betsClient.getHistory(player.token);

    expect(history.status, 'History should respond 200 OK').toBe(HttpStatus.Ok);
    expect(history.data, 'History of a new player should be a single empty page').toEqual({
      items: [],
      page: 1,
      pageSize: PAGE_SIZE,
      total: 0,
      totalPages: 1,
    });
  });

  test('21 bets split into a full first page and one bet on the second', async ({
    betsClient,
    playerService,
    eventService,
    betService,
  }) => {
    const player = await playerService.createPlayerWithBalance(100);
    const home = getSelection(await eventService.createEvent(), Outcome.Home);
    const placedIds: number[] = [];
    // Sequential on purpose: history is ordered by creation time.
    for (let i = 0; i < PAGE_SIZE + 1; i++) {
      placedIds.push((await betService.placeSingle(player, home, 2)).id);
    }
    const newestFirst = placedIds.toReversed();

    const first = await betsClient.getHistory(player.token, { page: 1 });
    expect(first.status, 'Page 1 should respond 200 OK').toBe(HttpStatus.Ok);
    expect(first.data, 'Page 1 should report 21 bets on 2 pages').toMatchObject({
      page: 1,
      pageSize: PAGE_SIZE,
      total: PAGE_SIZE + 1,
      totalPages: 2,
    });
    expect(ids(first.data.items), 'Page 1 should hold the 20 newest bets, newest first').toEqual(
      newestFirst.slice(0, PAGE_SIZE),
    );

    const second = await betsClient.getHistory(player.token, { page: 2 });
    expect(second.status, 'Page 2 should respond 200 OK').toBe(HttpStatus.Ok);
    expect(second.data, 'Page 2 should report the same totals').toMatchObject({
      page: 2,
      pageSize: PAGE_SIZE,
      total: PAGE_SIZE + 1,
      totalPages: 2,
    });
    expect(ids(second.data.items), 'Page 2 should hold only the very first bet').toEqual([
      placedIds[0],
    ]);

    const allIds = [...ids(first.data.items), ...ids(second.data.items)];
    const repeated = allIds.filter((id, index) => allIds.indexOf(id) !== index);
    expect(repeated, 'No bet should appear on both pages').toEqual([]);
    expect(allIds.toSorted(), 'Both pages together should hold all 21 bets').toEqual(
      placedIds.toSorted(),
    );
  });

  test('status filter returns only bets in that status', async ({
    betsClient,
    playerService,
    eventService,
    betService,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const openEvent = await eventService.createEvent();
    const wonEvent = await eventService.createEvent();
    const openBet = await betService.placeSingle(player, getSelection(openEvent, Outcome.Home), 5);
    const wonBet = await betService.placeSingle(player, getSelection(wonEvent, Outcome.Home), 5);
    const settlement = await eventService.settleEvent(wonEvent.id, EventResult.Home);
    expect(settlement.settledBetIds, 'Setup: settling the event should settle the bet').toContain(
      wonBet.id,
    );

    const open = await betsClient.getHistory(player.token, { status: BetStatus.Open });
    expect(open.status, 'Filtered history should respond 200 OK').toBe(HttpStatus.Ok);
    expect(open.data.total, 'status=OPEN should count one bet').toBe(1);
    expect(ids(open.data.items), 'status=OPEN should return only the open bet').toEqual([
      openBet.id,
    ]);
    expect(open.data.items[0]?.status, 'Returned bet should be OPEN').toBe(BetStatus.Open);

    const won = await betsClient.getHistory(player.token, { status: BetStatus.Won });
    expect(won.status, 'Filtered history should respond 200 OK').toBe(HttpStatus.Ok);
    expect(won.data.total, 'status=WON should count one bet').toBe(1);
    expect(ids(won.data.items), 'status=WON should return only the won bet').toEqual([wonBet.id]);
    expect(won.data.items[0]?.status, 'Returned bet should be WON').toBe(BetStatus.Won);
  });

  test("history shows only the player's own bets", async ({
    betsClient,
    playerService,
    eventService,
    betService,
  }) => {
    const player = await playerService.createPlayerWithBalance(50);
    const other = await playerService.createPlayerWithBalance(50);
    const home = getSelection(await eventService.createEvent(), Outcome.Home);
    const ownBet = await betService.placeSingle(player, home, 5);
    const otherBet = await betService.placeSingle(other, home, 5);

    const history = await betsClient.getHistory(player.token);

    expect(history.status, 'History should respond 200 OK').toBe(HttpStatus.Ok);
    expect(history.data.total, 'Only the own bet should be counted').toBe(1);
    expect(ids(history.data.items), "Another player's bet must not leak into the history").toEqual([
      ownBet.id,
    ]);
    expect(ids(history.data.items), "Another player's bet id must be absent").not.toContain(
      otherBet.id,
    );
  });
});
