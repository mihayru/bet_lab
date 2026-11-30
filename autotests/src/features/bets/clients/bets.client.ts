import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import {
  BetSchema,
  HistoryPageSchema,
  type Bet,
  type HistoryPage,
  type HistoryQuery,
  type PlaceBetRequest,
} from '../models/bet.models';

export class BetsClient extends HttpClientBase {
  @step('POST /api/bets {1}')
  public placeBet(token: string, body: PlaceBetRequest): Promise<ApiResponse<Bet>> {
    return this.post('/api/bets', BetSchema, { token, data: body });
  }

  @step('GET /api/bets/{1}')
  public getBet(token: string, betId: number): Promise<ApiResponse<Bet>> {
    return this.get(`/api/bets/${betId}`, BetSchema, { token });
  }

  /** Bet history: optional status filter and page. */
  @step('GET /api/bets {1}')
  public getHistory(token: string, query: HistoryQuery = {}): Promise<ApiResponse<HistoryPage>> {
    return this.get('/api/bets', HistoryPageSchema, { token, params: query });
  }

  @step('POST /api/bets/{1}/cashout')
  public cashOut(token: string, betId: number): Promise<ApiResponse<Bet>> {
    return this.post(`/api/bets/${betId}/cashout`, BetSchema, { token });
  }
}
