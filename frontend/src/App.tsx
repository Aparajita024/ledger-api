import React, { useEffect, useState } from 'react';
import { ArrowLeft, Home, History, Settings, Sparkles, Wallet } from 'lucide-react';
import { AppScreen, Transaction, UserAccount } from './types';
import { api, type BackendAccount, type BackendTransaction } from './api';

import LoginScreen from './components/LoginScreen';
import RegistrationScreen from './components/RegistrationScreen';
import DashboardScreen from './components/DashboardScreen';
import SendMoneyScreen from './components/SendMoneyScreen';
import HistoryScreen from './components/HistoryScreen';
import SettingsScreen from './components/SettingsScreen';

const SESSION_STORAGE_KEY = 'ledger_session_v1';
const FALLBACK_AVATAR_URL = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200';

interface StoredSession {
  token: string;
  accountId: string;
  user: UserAccount;
}

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.trim());

const normalizeUsername = (ownerName: string) => ownerName.trim().toLowerCase().replace(/\s+/g, '_');

const formatAccountLabel = (accountId: string) => accountId.slice(0, 8).toUpperCase();

const formatTransactionTimestamp = (createdAt: string) => {
  const date = new Date(createdAt);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isSameDay) {
    return `Today, ${time}`;
  }

  if (isYesterday) {
    return `Yesterday, ${time}`;
  }

  return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ${time}`;
};

const mapAccountToUser = (account: BackendAccount, currencyPreference: 'USD' | 'INR' = 'INR'): UserAccount => {
  const balanceUSD = Number(account.balance);

  return {
    ownerName: account.owner_name,
    username: normalizeUsername(account.owner_name),
    accountIdentifier: account.id,
    balanceUSD,
    balanceINR: balanceUSD,
    twoFactorEnabled: true,
    avatarUrl: FALLBACK_AVATAR_URL,
    currencyPreference,
  };
};

const mapTransactionToUi = (
  transaction: BackendTransaction,
  currentAccountId: string,
  currencyPreference: 'USD' | 'INR',
): Transaction => {
  const amountInPreferredCurrency = Number(transaction.amount);
  const isOutgoing = transaction.from_account_id === currentAccountId || transaction.type === 'withdrawal';
  const isIncoming = transaction.to_account_id === currentAccountId || transaction.type === 'deposit';

  let title = 'Transfer';
  let description = 'Ledger transaction';

  if (transaction.type === 'deposit') {
    title = 'Deposit';
    description = 'Funds deposited into your account';
  } else if (isOutgoing) {
    const recipient = transaction.to_account_id ? formatAccountLabel(transaction.to_account_id) : 'Unknown';
    title = `Transfer to ${recipient}`;
    description = `Transferred funds to account ${recipient}`;
  } else if (isIncoming) {
    const sender = transaction.from_account_id ? formatAccountLabel(transaction.from_account_id) : 'External';
    title = `Transfer from ${sender}`;
    description = `Received funds from account ${sender}`;
  }

  const status = transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1);

  return {
    id: transaction.id,
    title,
    description,
    amount: amountInPreferredCurrency,
    currency: currencyPreference,
    type: isOutgoing ? 'send' : 'receive',
    status: status as Transaction['status'],
    timestamp: formatTransactionTimestamp(transaction.created_at),
    category: transaction.type === 'deposit' ? 'Deposit' : 'Transfer',
    reference: transaction.id,
    flagReason: transaction.flag_reason,
  };
};

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('login');
  const [user, setUser] = useState<UserAccount | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState('');
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const persistSession = (session: StoredSession) => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  };

  const readSession = (): StoredSession | null => {
    const savedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!savedSession) {
      return null;
    }

    return JSON.parse(savedSession) as StoredSession;
  };

  const clearSession = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  };

  const refreshAccountState = async (accountId: string, token: string, currencyPreference: 'USD' | 'INR') => {
    const [account, history] = await Promise.all([
      api.getAccount(accountId, token),
      api.getTransactions(accountId, token),
    ]);

    const nextUser = mapAccountToUser(account, 'INR');
    const nextTransactions = history.map((transaction) => mapTransactionToUi(transaction, account.id, currencyPreference));

    setUser(nextUser);
    setTransactions(nextTransactions);
    persistSession({ token, accountId: account.id, user: nextUser });

    return { nextUser, nextTransactions };
  };

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const session = readSession();

      if (!session) {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
        return;
      }

      try {
        await refreshAccountState(session.accountId, session.token, session.user.currencyPreference);
        if (!cancelled) {
          setScreen('dashboard');
        }
      } catch {
        clearSession();
        if (!cancelled) {
          setUser(null);
          setTransactions([]);
          setScreen('login');
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      }
    };

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const triggerNotification = (msg: string) => {
    setNotificationMsg(msg);
    setShowNotification(true);
    setTimeout(() => {
      setShowNotification(false);
    }, 3000);
  };

  const handleLoginSuccess = async (username: string, password: string) => {
    try {
      const loginResponse = await api.login(username, password);
      const nextPreference = 'INR';
      if (!loginResponse.accountId) {
        throw new Error('Backend login response did not include an account id');
      }

      const { nextUser } = await refreshAccountState(loginResponse.accountId, loginResponse.accessToken, nextPreference);
      setScreen('dashboard');
      triggerNotification(`Logged in as ${nextUser.ownerName}`);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Unable to log in');
    }
  };

  const handleRegisterSuccess = async (ownerName: string, password: string, initialBalance: number) => {
    try {
      const account = await api.registerAccount({ ownerName, password, initialBalance });
      const loginResponse = await api.login(ownerName, password);
      if (!loginResponse.accountId) {
        throw new Error('Backend login response did not include an account id');
      }

      const nextUser = mapAccountToUser(account, 'INR');
      const nextTransactions = await api.getTransactions(loginResponse.accountId, loginResponse.accessToken);

      setUser(nextUser);
      setTransactions(nextTransactions.map((transaction) => mapTransactionToUi(transaction, account.id, nextUser.currencyPreference)));
      persistSession({ token: loginResponse.accessToken, accountId: account.id, user: nextUser });
      setScreen('dashboard');
      triggerNotification(`Account created for ${nextUser.ownerName}!`);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Unable to create account');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setTransactions([]);
    clearSession();
    setScreen('login');
    triggerNotification('Logged out successfully');
  };

  const handleUpdateUser = (updatedUser: UserAccount) => {
    setUser(updatedUser);
    const session = readSession();
    if (session) {
      persistSession({ ...session, user: updatedUser });
    }
  };

  const handleSendSuccess = async (amount: number, recipientName: string, recipientId: string) => {
    if (!user) {
      throw new Error('No account is currently logged in');
    }

    const session = readSession();
    if (!session) {
      throw new Error('Your session has expired. Please log in again.');
    }

    const recipientAccountId = isUuid(recipientId)
      ? recipientId
      : isUuid(recipientName)
        ? recipientName
        : (await api.lookupAccountByOwner(recipientName, session.token)).id;

    const amountInBackendCurrency = amount;

    await api.createTransfer(
      {
        fromAccountId: session.accountId,
        toAccountId: recipientAccountId,
        amount: amountInBackendCurrency,
      },
      session.token,
    );

    await refreshAccountState(session.accountId, session.token, user.currencyPreference);
    setScreen('history');
    triggerNotification(`Successfully transferred ₹${amount.toFixed(2)} to ${recipientName}`);
  };

  const handleDepositSuccess = async (amount: number) => {
    if (!user) {
      throw new Error('No account is currently logged in');
    }

    const session = readSession();
    if (!session) {
      throw new Error('Your session has expired. Please log in again.');
    }

    await api.depositFunds(session.accountId, amount, session.token);
    await refreshAccountState(session.accountId, session.token, user.currencyPreference);
    triggerNotification(`Successfully deposited ₹${amount.toFixed(2)} into your account!`);
  };

  const handleQuickSaveToggle = () => {
    triggerNotification('Auto-Save Smart Vault successfully configured (7.2% APY active)');
  };

  const renderActiveScreen = () => {
    switch (screen) {
      case 'register':
        return <RegistrationScreen onRegisterSuccess={handleRegisterSuccess} onNavigateToLogin={() => setScreen('login')} />;
      case 'login':
        return <LoginScreen onLoginSuccess={handleLoginSuccess} onNavigateToRegister={() => setScreen('register')} currentUser={user} />;
      case 'dashboard':
        return (
          <DashboardScreen
            user={user}
            transactions={transactions}
            onNavigate={(tgt) => setScreen(tgt)}
            onQuickSaveToggle={handleQuickSaveToggle}
            onDeposit={handleDepositSuccess}
          />
        );
      case 'send-money':
        return (
          <SendMoneyScreen
            user={user}
            onSendSuccess={handleSendSuccess}
            onBack={() => setScreen('dashboard')}
          />
        );
      case 'history':
        return (
          <HistoryScreen
            transactions={transactions}
            user={user}
            onNavigateHome={() => setScreen('dashboard')}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            user={user}
            onUpdateUser={handleUpdateUser}
            onLogout={handleLogout}
          />
        );
      default:
        if (!user) {
          return <LoginScreen onLoginSuccess={handleLoginSuccess} onNavigateToRegister={() => setScreen('register')} currentUser={user} />;
        }

        return (
          <DashboardScreen
            user={user}
            transactions={transactions}
            onNavigate={(tgt) => setScreen(tgt)}
            onQuickSaveToggle={handleQuickSaveToggle}
            onDeposit={handleDepositSuccess}
          />
        );
    }
  };

  const isNavigableScreen = screen !== 'login' && screen !== 'register' && screen !== 'send-money';

  if (isBootstrapping) {
    return (
      <div className="min-h-screen bg-[#f7f9fb] text-gray-900 flex items-center justify-center font-sans antialiased">
        <div className="flex items-center gap-3 text-[#006c49]">
          <Wallet className="w-5 h-5" />
          <span className="text-sm font-semibold tracking-wide uppercase">Loading Ledger</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-gray-900 flex flex-col font-sans relative antialiased selection:bg-emerald-500/10 selection:text-[#006c49]">
      
      {user && isNavigableScreen && (
        <header className="sticky top-0 bg-white/85 backdrop-blur-md z-40 transition-shadow duration-300 border-b border-gray-100">
          <div className="flex items-center justify-between px-6 h-16 w-full max-w-[1140px] mx-auto">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setScreen('dashboard')}
                className="hover:bg-gray-50 p-2 rounded-full transition-all text-[#006c49]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl font-bold text-[#006c49] tracking-tight flex items-center gap-1.5">
                <Wallet className="w-5 h-5" />
                <span>Ledger</span>
              </h1>
            </div>
            <button
              onClick={() => setScreen('settings')}
              className="w-9 h-9 rounded-full overflow-hidden border-2 border-emerald-500/30 hover:opacity-90 active:scale-95 transition-all outline-none"
            >
              <img
                className="w-full h-full object-cover"
                src={user.avatarUrl}
                alt="Profile Avatar"
                referrerPolicy="no-referrer"
              />
            </button>
          </div>
        </header>
      )}

      <main className={`flex-grow flex flex-col justify-center ${user && isNavigableScreen ? 'py-6 px-6 max-w-[1140px] mx-auto w-full' : 'items-center py-10'}`}>
        {renderActiveScreen()}
      </main>

      {user && isNavigableScreen && (
        <nav className="fixed bottom-0 left-0 w-full z-50 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_0_rgba(86,94,116,0.06)] border-t border-gray-100 flex justify-around items-center px-4 py-2.5 pb-safe rounded-t-2xl">
          <button
            onClick={() => setScreen('dashboard')}
            className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all duration-200 outline-none ${
              screen === 'dashboard'
                ? 'bg-emerald-500/10 text-[#006c49] font-bold scale-105'
                : 'text-gray-400 hover:text-[#006c49]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] uppercase tracking-wider font-semibold mt-1">Home</span>
          </button>

          <button
            onClick={() => setScreen('history')}
            className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all duration-200 outline-none ${
              screen === 'history'
                ? 'bg-emerald-500/10 text-[#006c49] font-bold scale-105'
                : 'text-gray-400 hover:text-[#006c49]'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="text-[10px] uppercase tracking-wider font-semibold mt-1">History</span>
          </button>

          <button
            onClick={() => setScreen('settings')}
            className={`flex flex-col items-center justify-center py-1.5 px-4 rounded-full transition-all duration-200 outline-none ${
              screen === 'settings'
                ? 'bg-emerald-500/10 text-[#006c49] font-bold scale-105'
                : 'text-gray-400 hover:text-[#006c49]'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[10px] uppercase tracking-wider font-semibold mt-1">Settings</span>
          </button>
        </nav>
      )}

      <div
        className={`fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-3 rounded-full text-xs shadow-xl transition-all duration-300 z-50 flex items-center gap-2 max-w-[90%] text-center ${
          showNotification ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0 animate-pulse" />
        <span className="font-medium">{notificationMsg}</span>
      </div>
    </div>
  );
}
