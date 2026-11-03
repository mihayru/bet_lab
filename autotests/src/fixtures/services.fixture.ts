import { PlayerService, type Player } from '@features/setup';
import { clientsTest } from './clients.fixture';

export interface ServicesFixture {
  playerService: PlayerService;
  /** A fresh player with zero balance and no bonus, created only if the test asks for it. */
  player: Player;
}

export const servicesTest = clientsTest.extend<ServicesFixture>({
  playerService: async ({ testApiClient }, use) => {
    await use(new PlayerService(testApiClient));
  },
  player: async ({ playerService }, use) => {
    await use(await playerService.createPlayer());
  },
});
