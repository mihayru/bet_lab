import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import {
  AuthResponseSchema,
  LogoutResponseSchema,
  UserSchema,
  type AuthResponse,
  type CredentialsRequest,
  type LogoutResponse,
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

  /** Clears the session cookie. A Bearer token is stateless and stays valid until it expires. */
  @step('POST /api/auth/logout')
  public logout(): Promise<ApiResponse<LogoutResponse>> {
    return this.post('/api/auth/logout', LogoutResponseSchema);
  }
}
