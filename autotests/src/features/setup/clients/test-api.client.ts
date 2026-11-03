import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import {
  HealthSchema,
  ResetSchema,
  TestPlayerSchema,
  type CreatePlayerRequest,
  type Health,
  type Reset,
  type TestPlayer,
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
}
