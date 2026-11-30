import { step } from '@utils/decorators';
import type { TestApiClient } from '@features/setup/clients/test-api.client';
import type { CreateEventRequest, Settlement } from '@features/setup/models/test-api.models';
import type { EventResult } from '@shared/enums/event-result.enum';
import type { Event } from '../models/event.models';

/** A test's own events: settling a seeded event would affect other tests. */
export class EventService {
  constructor(private readonly _testApiClient: TestApiClient) {}

  @step('Create event {0}')
  public async createEvent(options: CreateEventRequest = {}): Promise<Event> {
    const response = await this._testApiClient.createEvent(options);
    // `data` throws with the server's error body if setup failed.
    return response.data;
  }

  @step('Settle event {0} as {1}')
  public async settleEvent(eventId: number, result: EventResult): Promise<Settlement> {
    const response = await this._testApiClient.settleEvent(eventId, { result });
    return response.data;
  }
}
