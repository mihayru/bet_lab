import { HttpClientBase } from '@base/http-client-base';
import type { ApiResponse } from '@base/api-response';
import { step } from '@utils/decorators';
import { WalletSchema, type AmountRequest, type Wallet } from '../models/wallet.models';

export class WalletClient extends HttpClientBase {
  @step('GET /api/wallet')
  public getWallet(token: string): Promise<ApiResponse<Wallet>> {
    return this.get('/api/wallet', WalletSchema, { token });
  }

  @step('POST /api/wallet/deposit {1}')
  public deposit(token: string, body: AmountRequest): Promise<ApiResponse<Wallet>> {
    return this.post('/api/wallet/deposit', WalletSchema, { token, data: body });
  }

  @step('POST /api/wallet/withdraw {1}')
  public withdraw(token: string, body: AmountRequest): Promise<ApiResponse<Wallet>> {
    return this.post('/api/wallet/withdraw', WalletSchema, { token, data: body });
  }
}
