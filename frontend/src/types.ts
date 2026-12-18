export type TransactionStatus = 'Completed' | 'Flagged' | 'Blocked';

export type TransactionType = 'send' | 'receive';

export interface Transaction {
  id: string;
  title: string;
  description: string;
  amount: number;
  currency: 'USD' | 'INR';
  type: TransactionType;
  status: TransactionStatus;
  timestamp: string;
  category?: string;
  reference?: string;
  flagReason?: string | null;
}

export interface UserAccount {
  ownerName: string;
  username: string;
  accountIdentifier: string;
  balanceUSD: number;
  balanceINR: number;
  twoFactorEnabled: boolean;
  avatarUrl: string;
  currencyPreference: 'USD' | 'INR';
}

export type AppScreen =
  | 'login'
  | 'register'
  | 'dashboard'
  | 'send-money'
  | 'history'
  | 'settings';
