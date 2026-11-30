import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import { z } from 'zod';
import { EventSchema, type Event } from '../models/event.models';

/** Public event endpoints: no token needed. */
export class EventsClient extends HttpClientBase {
  @step('GET /api/events')
  public getEvents(): Promise<ApiResponse<Event[]>> {
    return this.get('/api/events', z.array(EventSchema));
  }

  @step('GET /api/events/{0}')
  public getEvent(eventId: number): Promise<ApiResponse<Event>> {
    return this.get(`/api/events/${eventId}`, EventSchema);
  }
}
