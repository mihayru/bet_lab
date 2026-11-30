import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import {
  EventSchema,
  SelectionSchema,
  type Event,
  type Selection,
} from '@features/events/models/event.models';
import {
  HealthSchema,
  ResetSchema,
  SettlementSchema,
  TestPlayerSchema,
  type CreateEventRequest,
  type CreatePlayerRequest,
  type Health,
  type Reset,
  type Settlement,
  type SettleEventRequest,
  type TestPlayer,
  type UpdateOddsRequest,
} from '../models/test-api.models';

/** /api/test/* — available only when the app runs with TEST_MODE=true. */
export class TestApiClient extends HttpClientBase {
  @step('GET /api/health')
  public getHealth(): Promise<ApiResponse<Health>> {
    return this.get('/api/health', HealthSchema);
  }

  @step('POST /api/test/reset')
  public reset(): Promise<ApiResponse<Reset>> {
    return this.post('/api/test/reset', ResetSchema);
  }

  @step('POST /api/test/players {0}')
  public createPlayer(body: CreatePlayerRequest): Promise<ApiResponse<TestPlayer>> {
    return this.post('/api/test/players', TestPlayerSchema, { data: body });
  }

  @step('POST /api/test/events {0}')
  public createEvent(body: CreateEventRequest = {}): Promise<ApiResponse<Event>> {
    return this.post('/api/test/events', EventSchema, { data: body });
  }

  /** Results the event and settles every open bet that can now be settled. */
  @step('POST /api/test/events/{0}/settle {1}')
  public settleEvent(eventId: number, body: SettleEventRequest): Promise<ApiResponse<Settlement>> {
    return this.post(`/api/test/events/${eventId}/settle`, SettlementSchema, { data: body });
  }

  @step('PATCH /api/test/selections/{0} {1}')
  public updateOdds(selectionId: number, body: UpdateOddsRequest): Promise<ApiResponse<Selection>> {
    return this.patch(`/api/test/selections/${selectionId}`, SelectionSchema, { data: body });
  }
}
