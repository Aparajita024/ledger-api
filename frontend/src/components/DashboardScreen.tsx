import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, Send, PlusCircle, ShoppingBag, ArrowUpRight, ArrowDownLeft, ShieldAlert, Ban, Star, Sparkles, ChevronRight, X, Wallet, CheckCircle2 } from 'lucide-react';
import { Transaction, UserAccount } from '../types';

interface DashboardScreenProps {
  user: UserAccount;
  transactions: Transaction[];
  onNavigate: (screen: 'send-money' | 'history' | 'settings') => void;
  onQuickSaveToggle: () => void;
  onDeposit: (amount: number) => Promise<void>;
}

export default function DashboardScreen({ user, transactions, onNavigate, onQuickSaveToggle, onDeposit }: DashboardScreenProps) {
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('1000');
  const [isDepositing, setIsDepositing] = useState(false);
  const [depositError, setDepositError] = useState('');

  const recentTransactions = transactions.slice(0, 5);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-100';
      case 'Flagged':
        return 'bg-amber-50 text-amber-700 border border-amber-100';
      case 'Blocked':
        return 'bg-red-50 text-red-700 border border-red-100';
      default:
        return 'bg-gray-50 text-gray-700';
    }
  };

  const formatAmount = (amount: number) => {
    return '₹' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const getTransactionIcon = (item: Transaction) => {
    if (item.status === 'Blocked') {
      return <Ban className="w-5 h-5 text-red-600" />;
    }
    if (item.status === 'Flagged') {
      return <ShieldAlert className="w-5 h-5 text-amber-600" />;
    }
    if (item.type === 'receive') {
      return <ArrowDownLeft className="w-5 h-5 text-emerald-600" />;
    }
    return <ShoppingBag className="w-5 h-5 text-[#565e74]" />;
  };

  const getIconBackground = (item: Transaction) => {
    if (item.status === 'Blocked') return 'bg-red-50';
    if (item.status === 'Flagged') return 'bg-amber-50';
    if (item.type === 'receive') return 'bg-emerald-50';
    return 'bg-slate-100';
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(depositAmount);
    if (isNaN(parsed) || parsed <= 0) {
      setDepositError('Please enter a valid amount greater than 0');
      return;
    }

    try {
      setIsDepositing(true);
      setDepositError('');
      await onDeposit(parsed);
      setShowDepositModal(false);
      setDepositAmount('1000');
    } catch (err) {
      setDepositError(err instanceof Error ? err.message : 'Deposit failed');
    } finally {
      setIsDepositing(false);
    }
  };

  const quickAmounts = [500, 1000, 5000, 10000, 50000];

  return (
    <div className="w-full max-w-[1140px] mx-auto pb-8 space-y-6 animate-in fade-in duration-300">
      <section className="space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Dashboard Overview</p>
          <h2 className="text-xl font-bold text-gray-900">Welcome back, {user.ownerName}</h2>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_4px_20px_0_rgba(86,94,116,0.04)] relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 bg-[#006c49]/5 rounded-full blur-3xl"></div>
          <div className="relative z-10">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Total Balance</p>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl md:text-4xl font-bold text-gray-900 font-sans tracking-tight">
                {formatAmount(user.balanceINR)}
              </span>
            </div>
            <div className="mt-3.5 flex items-center gap-1.5 text-[#006c49] font-medium text-xs">
              <TrendingUp className="w-4 h-4" />
              <span>Available for instant transfer & payments</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4">
        <button
          onClick={() => onNavigate('send-money')}
          className="flex items-center justify-center gap-2 py-3.5 px-4 bg-[#006c49] text-white rounded-xl hover:opacity-95 active:scale-[0.98] transition-all shadow-sm shadow-emerald-700/10 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="text-sm font-semibold">Send Money</span>
        </button>
        <button
          onClick={() => {
            setDepositError('');
            setShowDepositModal(true);
          }}
          className="flex items-center justify-center gap-2 py-3.5 px-4 bg-white border-2 border-[#006c49] text-[#006c49] rounded-xl hover:bg-emerald-50/30 active:scale-[0.98] transition-all text-sm font-semibold cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add Funds</span>
        </button>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900">Recent Activity</h3>
          {recentTransactions.length > 0 && (
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#006c49] hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_0_rgba(86,94,116,0.03)] overflow-hidden divide-y divide-gray-50">
          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center text-gray-400 space-y-2">
              <Wallet className="w-8 h-8 mx-auto text-gray-300" />
              <p className="text-sm font-medium text-gray-600">No transactions yet</p>
              <p className="text-xs text-gray-400">Click &ldquo;Add Funds&rdquo; above to make your first deposit, or send funds to any recipient.</p>
            </div>
          ) : (
            recentTransactions.map((item) => {
              const isExpense = item.type === 'send';
              const displayColor = item.status === 'Blocked' ? 'text-gray-400 line-through' : isExpense ? 'text-red-600' : 'text-emerald-600';
              const sign = isExpense ? '-' : '+';

              return (
                <div
                  key={item.id}
                  onClick={() => onNavigate('history')}
                  className="flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-full ${getIconBackground(item)} flex items-center justify-center transition-transform group-hover:scale-105 duration-200`}>
                      {getTransactionIcon(item)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{item.timestamp}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-mono font-bold ${displayColor}`}>
                      {sign}
                      {formatAmount(item.amount)}
                    </p>
                    <span className={`inline-flex items-center px-2 py-0.5 mt-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${getStatusStyle(item.status)}`}>
                      {item.status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="bg-[#0b1c30] text-white p-6 rounded-2xl relative overflow-hidden shadow-xl shadow-slate-950/10">
        <div className="absolute right-[-10%] top-[-10%] w-36 h-36 bg-[#10b981]/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h4 className="text-base font-semibold">Atomic Ledger Architecture</h4>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed max-w-[340px]">
            Powered by row-level isolation, deterministic lock ordering, idempotency replay, and real-time rule-based fraud detection.
          </p>
          <button
            onClick={onQuickSaveToggle}
            className="bg-[#006c49] text-white px-5 py-2 rounded-full text-[10px] font-semibold uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            Activate Smart Reserve
          </button>
        </div>
      </section>

      <AnimatePresence>
        {showDepositModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDepositModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-[420px] bg-white rounded-2xl p-6 shadow-2xl border border-gray-100 z-10 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#006c49] flex items-center justify-center">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">Add Funds</h3>
                    <p className="text-xs text-gray-400">Deposit money into your account</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDepositModal(false)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {depositError && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg text-xs font-medium border border-red-100">
                  {depositError}
                </div>
              )}

              <form onSubmit={handleDepositSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">
                    Amount to Deposit (INR)
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-gray-500 font-bold text-base">₹</span>
                    <input
                      type="number"
                      step="any"
                      min="1"
                      required
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="w-full pl-8 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base font-bold text-gray-900 focus:bg-white focus:border-[#006c49] focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                      placeholder="Enter amount"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">
                    Quick Amounts
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {quickAmounts.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDepositAmount(amt.toString())}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          depositAmount === amt.toString()
                            ? 'bg-[#006c49] text-white border-[#006c49]'
                            : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        +₹{amt.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDepositModal(false)}
                    className="flex-1 py-3 text-xs font-semibold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isDepositing}
                    className="flex-1 py-3 text-xs font-semibold text-white bg-[#006c49] rounded-xl hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isDepositing ? (
                      <span>Processing...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirm Deposit</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
