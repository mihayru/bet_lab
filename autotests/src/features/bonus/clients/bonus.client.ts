import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import { z } from 'zod';
import { BonusSchema, type Bonus } from '../models/bonus.models';

export class BonusClient extends HttpClientBase {
  @step('GET /api/bonuses')
  public getBonuses(token: string): Promise<ApiResponse<Bonus[]>> {
    return this.get('/api/bonuses', z.array(BonusSchema), { token });
  }

  @step('POST /api/bonuses/{1}/opt-in')
  public optIn(token: string, bonusId: number): Promise<ApiResponse<Bonus>> {
    return this.post(`/api/bonuses/${bonusId}/opt-in`, BonusSchema, { token });
  }

  @step('POST /api/bonuses/{1}/opt-out')
  public optOut(token: string, bonusId: number): Promise<ApiResponse<Bonus>> {
    return this.post(`/api/bonuses/${bonusId}/opt-out`, BonusSchema, { token });
  }
}
