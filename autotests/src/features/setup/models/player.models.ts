import type { Bonus } from '@features/bonus/models/bonus.models';
import type { Wallet } from '@features/wallet/models/wallet.models';

/** A ready-to-use player: everything a test needs to act as them. */
export interface Player {
  id: string;
  email: string;
  password: string;
  token: string;
  wallet: Wallet;
  bonus: Bonus | null;
}
