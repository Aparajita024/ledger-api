import { UserAccount } from './types';

export interface BackendAccount {
  id: string;
  owner_name: string;
  balance: string | number;
  created_at: string;
}

export interface BackendTransaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'transfer';
  status: 'completed' | 'flagged' | 'blocked';
  from_account_id: string | null;
  to_account_id: string | null;
  amount: string | number;
  is_flagged: boolean;
  flag_reason: string | null;
  created_at: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  accountId: string | null;
}

interface RawLoginResponse {
  access_token: string;
  token_type: string;
  account_id: string | null;
}

interface RegisterAccountRequest {
  ownerName: string;
  password: string;
  initialBalance: number;
}

interface TransferRequest {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
}

const DEFAULT_API_BASE_URL = 'http://localhost:8000';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || DEFAULT_API_BASE_URL;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);

  if (!response.ok) {
    let detail = 'Request failed';

    try {
      const payload = await response.json();
      detail = typeof payload?.detail === 'string' ? payload.detail : payload?.detail?.message || detail;
    } catch {
      detail = response.statusText || detail;
    }

    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  async registerAccount(payload: RegisterAccountRequest): Promise<BackendAccount> {
    return request<BackendAccount>('/accounts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        owner_name: payload.ownerName,
        password: payload.password,
        initial_balance: payload.initialBalance,
      }),
    });
  },

  async login(username: string, password: string): Promise<LoginResponse> {
    const response = await request<RawLoginResponse>('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ username, password }).toString(),
    });

    return {
      accessToken: response.access_token,
      tokenType: response.token_type,
      accountId: response.account_id,
    };
  },

  async getAccount(accountId: string, token: string): Promise<BackendAccount> {
    return request<BackendAccount>(`/accounts/${accountId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  async lookupAccountByOwner(ownerName: string, token: string): Promise<BackendAccount> {
    return request<BackendAccount>(`/accounts/by-owner/${encodeURIComponent(ownerName)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  async getTransactions(accountId: string, token: string): Promise<BackendTransaction[]> {
    return request<BackendTransaction[]>(`/accounts/${accountId}/transactions`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  async createTransfer(payload: TransferRequest, token: string, idempotencyKey?: string): Promise<BackendTransaction> {
    return request<BackendTransaction>('/transfers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from_account_id: payload.fromAccountId,
        to_account_id: payload.toAccountId,
        amount: payload.amount,
      }),
    });
  },

  async depositFunds(accountId: string, amount: number, token: string): Promise<BackendTransaction> {
    return request<BackendTransaction>(`/accounts/${accountId}/deposit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ amount }),
    });
  },
};

export const mapAccountToSessionUser = (account: BackendAccount, currencyPreference: UserAccount['currencyPreference'] = 'INR'): UserAccount => {
  const balanceUSD = Number(account.balance);

  return {
    ownerName: account.owner_name,
    username: account.owner_name.trim().toLowerCase().replace(/\s+/g, '_'),
    accountIdentifier: account.id,
    balanceUSD,
    balanceINR: balanceUSD,
    twoFactorEnabled: true,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    currencyPreference,
  };
};