import { BetService } from '@features/bets';
import { EventService } from '@features/events';
import { PlayerService, type Player } from '@features/setup';
import { clientsTest } from './clients.fixture';

export interface ServicesFixture {
  playerService: PlayerService;
  eventService: EventService;
  betService: BetService;
  /** A fresh player with zero balance and no bonus, created only if the test asks for it. */
  player: Player;
}

export const servicesTest = clientsTest.extend<ServicesFixture>({
  playerService: async ({ testApiClient }, use) => {
    await use(new PlayerService(testApiClient));
  },
  eventService: async ({ testApiClient }, use) => {
    await use(new EventService(testApiClient));
  },
  betService: async ({ betsClient }, use) => {
    await use(new BetService(betsClient));
  },
  player: async ({ playerService }, use) => {
    await use(await playerService.createPlayer());
  },
});
