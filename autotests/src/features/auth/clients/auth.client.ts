import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import {
  AuthResponseSchema,
  UserSchema,
  type AuthResponse,
  type CredentialsRequest,
  type User,
} from '../models/auth.models';

export class AuthClient extends HttpClientBase {
  @step('POST /api/auth/register')
  public register(body: CredentialsRequest): Promise<ApiResponse<AuthResponse>> {
    return this.post('/api/auth/register', AuthResponseSchema, { data: body });
  }

  @step('POST /api/auth/login')
  public login(body: CredentialsRequest): Promise<ApiResponse<AuthResponse>> {
    return this.post('/api/auth/login', AuthResponseSchema, { data: body });
  }

  @step('GET /api/auth/me')
  public getMe(token: string): Promise<ApiResponse<User>> {
    return this.get('/api/auth/me', UserSchema, { token });
  }
}
