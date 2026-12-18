import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Filter, CheckCircle2, AlertTriangle, Ban, Calendar, Clock, CreditCard, ChevronDown, Download, HelpCircle, X, ShieldAlert, Check } from 'lucide-react';
import { Transaction, UserAccount, TransactionStatus } from '../types';

interface HistoryScreenProps {
  transactions: Transaction[];
  user: UserAccount;
  onNavigateHome: () => void;
}

export default function HistoryScreen({ transactions, user, onNavigateHome }: HistoryScreenProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'sent' | 'received' | 'flagged'>('all');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [showcaseState, setShowcaseState] = useState<'none' | 'success' | 'flagged' | 'blocked'>('none');

  const handleTabChange = (tab: 'all' | 'sent' | 'received' | 'flagged') => {
    setActiveTab(tab);
  };

  const getStatusStyle = (status: TransactionStatus) => {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-100/60 text-emerald-700';
      case 'Flagged':
        return 'bg-amber-100 text-amber-700';
      case 'Blocked':
        return 'bg-red-100 text-red-700';
    }
  };

  const formatAmount = (amount: number) => {
    return '₹' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (activeTab === 'sent') return tx.type === 'send';
    if (activeTab === 'received') return tx.type === 'receive';
    if (activeTab === 'flagged') return tx.status === 'Flagged';
    return true;
  });

  const triggerToast = () => {
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 2000);
  };

  const groupedTransactions: { [key: string]: Transaction[] } = {};
  filteredTransactions.forEach((tx) => {
    let dateHeader = tx.timestamp;
    if (tx.timestamp.includes('Today')) {
      dateHeader = 'Today, Oct 24';
    } else if (tx.timestamp.includes('Yesterday')) {
      dateHeader = 'Yesterday, Oct 23';
    } else {
      dateHeader = tx.timestamp.split(' ')[0] + ' ' + tx.timestamp.split(' ')[1] || tx.timestamp;
    }

    if (!groupedTransactions[dateHeader]) {
      groupedTransactions[dateHeader] = [];
    }
    groupedTransactions[dateHeader].push(tx);
  });

  return (
    <div className="w-full max-w-[1140px] mx-auto pb-12 animate-in fade-in duration-300">
      <header className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Transaction Summaries</h1>
        <p className="text-xs text-gray-400 mt-1">Review the status of your recent funds transfer.</p>
      </header>

      <div className="mb-6 p-4 bg-gray-50 border border-gray-100 rounded-2xl">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2.5">
          Live Status Template Demos
        </span>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setShowcaseState(showcaseState === 'success' ? 'none' : 'success')}
            className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all ${
              showcaseState === 'success' ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm' : 'bg-white border-gray-200 text-gray-700'
            }`}
          >
            Success State
          </button>
          <button
            onClick={() => setShowcaseState(showcaseState === 'flagged' ? 'none' : 'flagged')}
            className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all ${
              showcaseState === 'flagged' ? 'bg-amber-600 border-amber-600 text-white shadow-sm' : 'bg-white border-gray-200 text-gray-700'
            }`}
          >
            Flagged State
          </button>
          <button
            onClick={() => setShowcaseState(showcaseState === 'blocked' ? 'none' : 'blocked')}
            className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all ${
              showcaseState === 'blocked' ? 'bg-red-600 border-red-600 text-white shadow-sm' : 'bg-white border-gray-200 text-gray-700'
            }`}
          >
            Blocked State
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {showcaseState === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-8 p-5 bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col md:flex-row items-center md:items-start gap-5 border-l-4 border-l-emerald-600"
          >
            <div className="flex-shrink-0">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border-4 border-emerald-500 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-9 h-9 fill-emerald-50/20" />
              </div>
            </div>
            <div className="flex-grow text-center md:text-left">
              <span className="inline-flex px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-semibold text-[10px] mb-2.5 uppercase tracking-wider">
                Completed
              </span>
              <h2 className="text-lg font-bold text-gray-900 mb-1">Transfer complete</h2>
              <p className="text-xs text-gray-500 max-w-xl mb-4 leading-relaxed">
                Your transfer of ₹2,450.00 to Alex Rivera has been processed successfully. The recipient will see the funds within 30 minutes.
              </p>
              <div className="grid grid-cols-3 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100 text-left">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 block mb-0.5 uppercase tracking-wider">REFERENCE</span>
                  <span className="font-mono text-xs text-gray-700">TXN-88219901</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-gray-400 block mb-0.5 uppercase tracking-wider">DATE</span>
                  <span className="font-mono text-xs text-gray-700">Oct 24, 2023</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-gray-400 block mb-0.5 uppercase tracking-wider">METHOD</span>
                  <span className="font-mono text-xs text-gray-700">Instant Pay</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2 w-full md:w-auto">
              <button
                onClick={triggerToast}
                className="bg-[#006c49] text-white px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-95 active:scale-95 transition-all"
              >
                Download Receipt
              </button>
              <button
                onClick={onNavigateHome}
                className="border border-[#006c49] text-[#006c49] px-4 py-2 rounded-lg text-xs font-semibold hover:bg-emerald-50 active:scale-95 transition-all"
              >
                Back to Home
              </button>
            </div>
          </motion.div>
        )}

        {showcaseState === 'flagged' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-8 p-5 bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col border-l-4 border-l-amber-500"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-flex px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold text-[10px] mb-0.5 uppercase">
                  Flagged
                </span>
                <h3 className="text-base font-bold text-gray-900">Transfer complete but flagged</h3>
              </div>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed mb-4">
              Your transfer to the new vendor has been sent, but our system has flagged it for a secondary manual review.{' '}
              <span className="font-semibold text-gray-900">"This amount is larger than usual"</span> for your typical monthly activity. No action is required from you at this time.
            </p>
            <div className="p-3 bg-amber-50/60 rounded-lg border border-amber-100 flex items-start gap-2">
              <HelpCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-900 leading-normal">
                Most reviews are completed within 4 business hours. You will receive a notification once the review is finalized.
              </p>
            </div>
          </motion.div>
        )}

        {showcaseState === 'blocked' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-8 p-5 bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col border-l-4 border-l-red-500"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-11 h-11 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <Ban className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-flex px-2 py-0.5 bg-red-100 text-red-800 rounded font-semibold text-[10px] mb-0.5 uppercase">
                  Blocked
                </span>
                <h3 className="text-base font-bold text-gray-900">Transfer blocked</h3>
              </div>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed mb-4">
              We were unable to process this transaction. Our security protocols have intervened because{' '}
              <span className="font-semibold text-gray-900">"This amount exceeds our security limit"</span> for unverified external accounts.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => alert('Support line initiated: Our security team is reviewing your limit.')}
                className="bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-95 active:scale-95 transition-all flex-1"
              >
                Contact Support
              </button>
              <button
                onClick={onNavigateHome}
                className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-xs font-semibold hover:bg-gray-50 active:scale-95 transition-all flex-1"
              >
                Adjust Amount
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sticky top-16 bg-transparent pt-2 pb-3 z-20">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {(['all', 'sent', 'received', 'flagged'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => handleTabChange(tab)}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all uppercase tracking-wider ${
                activeTab === tab
                  ? 'bg-[#006c49] text-white shadow-sm'
                  : 'bg-white text-gray-500 border border-gray-150 hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <section className="mt-2 space-y-4">
        {Object.keys(groupedTransactions).length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 shadow-sm text-gray-400">
            No transactions found matching this filter
          </div>
        ) : (
          Object.keys(groupedTransactions).map((date) => (
            <div key={date} className="space-y-2">
              <div className="text-xs font-bold text-gray-400 px-1 uppercase tracking-widest">{date}</div>

              <div className="space-y-2.5">
                {groupedTransactions[date].map((item) => {
                  const isExpense = item.type === 'send';
                  const displayColor =
                    item.status === 'Blocked'
                      ? 'text-gray-400 line-through'
                      : isExpense
                      ? 'text-red-600'
                      : 'text-emerald-600';
                  const sign = isExpense ? '-' : '+';

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedTx(item)}
                      className="group bg-white p-4 rounded-xl flex items-center justify-between cursor-pointer active:scale-[0.99] transition-all shadow-[0_4px_20px_0_rgba(86,94,116,0.02)] border border-transparent hover:border-gray-200"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 duration-200 ${
                            item.status === 'Blocked'
                              ? 'bg-red-50 text-red-500'
                              : item.status === 'Flagged'
                              ? 'bg-amber-50 text-amber-500'
                              : isExpense
                              ? 'bg-red-50 text-red-500'
                              : 'bg-emerald-50 text-emerald-500'
                          }`}
                        >
                          {item.status === 'Blocked' ? (
                            <Ban className="w-5 h-5" />
                          ) : item.status === 'Flagged' ? (
                            <AlertTriangle className="w-5 h-5" />
                          ) : isExpense ? (
                            <Download className="w-5 h-5 rotate-180" />
                          ) : (
                            <Download className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{item.description}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-mono font-bold ${displayColor}`}>
                          {sign}
                          {formatAmount(item.amount)}
                        </p>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 mt-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${getStatusStyle(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>

      <AnimatePresence>
        {selectedTx && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTx(null)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            ></motion.div>

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-[500px] bg-white rounded-t-3xl p-6 shadow-2xl z-10"
            >
              <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6"></div>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-0.5">Transaction Details</h2>
                  <p className="font-mono text-xs text-gray-400">ID: {selectedTx.id}</p>
                </div>
                <button
                  onClick={() => setSelectedTx(null)}
                  className="hover:bg-gray-100 p-1.5 rounded-full transition-all text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Amount</span>
                  <span className="text-lg font-bold text-[#006c49] font-mono">
                    {selectedTx.type === 'send' ? '-' : '+'}
                    {formatAmount(selectedTx.amount)}
                  </span>
                </div>

                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusStyle(selectedTx.status)}`}>
                    {selectedTx.status}
                  </span>
                </div>

                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Timestamp</span>
                  <span className="text-xs text-gray-700 font-semibold">{selectedTx.timestamp}</span>
                </div>

                <div className="py-2">
                  <span className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Description / Flag Reason</span>
                  <p className="text-xs text-gray-600 p-4 bg-gray-50 rounded-xl leading-relaxed border border-gray-100">
                    {selectedTx.flagReason
                      ? `Security notice: ${selectedTx.flagReason}`
                      : selectedTx.status === 'Completed'
                      ? `Successfully processed (${selectedTx.title}). Funds have been finalized and cleared by the ledger.`
                      : selectedTx.status === 'Flagged'
                      ? `This transaction was flagged: amount or velocity triggered fraud rules for review.`
                      : `Transaction was blocked: Security limits exceeded.`}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedTx(null);
                  triggerToast();
                }}
                className="w-full mt-6 py-3.5 bg-[#006c49] text-white rounded-xl font-semibold hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download Receipt</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div
        className={`fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-2.5 rounded-full text-xs shadow-lg transition-all duration-300 z-50 flex items-center gap-2 ${
          showToast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <Check className="w-4 h-4 text-emerald-400" />
        <span>Receipt downloaded to device</span>
      </div>
    </div>
  );
}
