import { step } from '@utils/decorators';
import type { Selection } from '@features/events/models/event.models';
import type { Player } from '@features/setup/models/player.models';
import { BetType } from '@shared/enums/bet-type.enum';
import type { BetsClient } from '../clients/bets.client';
import type { Bet } from '../models/bet.models';

/** Places bets as setup for a test, at the selections' current odds. */
export class BetService {
  constructor(private readonly _betsClient: BetsClient) {}

  @step('Place a {2} EUR single')
  public placeSingle(player: Player, selection: Selection, stake: number): Promise<Bet> {
    return this._place(player, BetType.Single, [selection], stake);
  }

  @step('Place a {2} EUR multi')
  public placeMulti(player: Player, selections: Selection[], stake: number): Promise<Bet> {
    return this._place(player, BetType.Multi, selections, stake);
  }

  private async _place(
    player: Player,
    type: BetType,
    selections: Selection[],
    stake: number,
  ): Promise<Bet> {
    const response = await this._betsClient.placeBet(player.token, {
      type,
      stake,
      selections: selections.map(({ id, odds }) => ({ selectionId: id, odds })),
    });
    // `data` throws with the server's error body if setup failed.
    return response.data;
  }
}
