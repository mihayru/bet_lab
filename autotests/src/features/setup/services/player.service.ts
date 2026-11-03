import { step } from '@utils/decorators';
import type { TestApiClient } from '../clients/test-api.client';
import type { CreatePlayerRequest } from '../models/test-api.models';
import type { Player } from '../models/player.models';

/** Builds players in the exact state a test needs, in one request instead of a UI/API journey. */
export class PlayerService {
  constructor(private readonly _testApiClient: TestApiClient) {}

  @step('Create player {0}')
  public async createPlayer(options: CreatePlayerRequest = {}): Promise<Player> {
    const response = await this._testApiClient.createPlayer(options);
    // `data` throws with the server's error body if setup failed.
    const { user, password, token, wallet, bonus } = response.data;
    return { id: user.id, email: user.email, password, token, wallet, bonus };
  }

  @step('Create player with {0} EUR real balance')
  public createPlayerWithBalance(realBalance: number): Promise<Player> {
    return this.createPlayer({ realBalance });
  }

  @step('Create player with {0} EUR real balance and an active welcome bonus')
  public createPlayerWithActiveBonus(realBalance: number, bonusAmount = 20): Promise<Player> {
    return this.createPlayer({ realBalance, bonus: { status: 'ACTIVE', amount: bonusAmount } });
  }
}
