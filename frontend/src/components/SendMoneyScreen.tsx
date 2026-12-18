import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, User, Search, Wallet, CheckCircle2, AlertTriangle, HelpCircle, Send } from 'lucide-react';
import { QUICK_CONTACTS } from '../data';
import { UserAccount } from '../types';

interface SendMoneyScreenProps {
  user: UserAccount;
  onSendSuccess: (amount: number, recipientName: string, recipientId: string) => Promise<void>;
  onBack: () => void;
}

export default function SendMoneyScreen({ user, onSendSuccess, onBack }: SendMoneyScreenProps) {
  const [recipient, setRecipient] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [amountStr, setAmountStr] = useState('0.00');
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [transferError, setTransferError] = useState('');

  const currencySymbol = '₹';
  const availableBalance = user.balanceINR;

  const handleAppendValue = (val: string) => {
    setAmountStr((prev) => {
      if (prev === '0.00') {
        if (val === '.') return '0.';
        return val;
      }
      if (val === '.' && prev.includes('.')) return prev;
      if (prev.includes('.')) {
        const parts = prev.split('.');
        if (parts[1].length >= 2) return prev;
      }
      if (prev.replace('.', '').length >= 9) return prev;
      return prev + val;
    });
  };

  const handleBackspace = () => {
    setAmountStr((prev) => {
      if (prev.length <= 1) return '0.00';
      const next = prev.slice(0, -1);
      if (next === '' || next === '0.') return '0.00';
      return next;
    });
  };

  const currentAmount = parseFloat(amountStr) || 0;
  const isOverdrawn = currentAmount > availableBalance;

  const handleSelectContact = (name: string, id: string) => {
    setRecipient(name);
    setRecipientId(id);
  };

  const handleContinue = () => {
    setTransferError('');
    if (currentAmount <= 0) {
      setTransferError('Please enter a valid amount to send');
      return;
    }
    if (!recipient.trim()) {
      setTransferError('Please enter or select a recipient');
      return;
    }
    if (isOverdrawn) {
      setTransferError('Insufficient funds available for this transfer');
      return;
    }
    setShowConfirm(true);
  };

  const handleConfirmAndSend = async () => {
    try {
      setIsSending(true);
      setTransferError('');
      await onSendSuccess(currentAmount, recipient.trim(), recipientId);
      setIsSending(false);
      setIsSuccess(true);
      setTimeout(() => {
        setAmountStr('0.00');
        setRecipient('');
        setRecipientId('');
        setShowConfirm(false);
        setIsSuccess(false);
      }, 1200);
    } catch (error) {
      setIsSending(false);
      setIsSuccess(false);
      setTransferError(error instanceof Error ? error.message : 'Unable to complete transfer');
    }
  };

  return (
    <div className="w-full max-w-[1140px] mx-auto pb-12 animate-in fade-in duration-300">
      <header className="flex items-center justify-between h-16 border-b border-gray-100 mb-6">
        <button
          onClick={onBack}
          className="hover:bg-gray-100 p-2 rounded-full transition-all text-[#006c49]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-semibold text-lg text-gray-900">Send Money</h1>
        <div className="w-10 h-10 rounded-full overflow-hidden border border-gray-200">
          <img
            className="w-full h-full object-cover"
            src={user.avatarUrl}
            alt="Owner Avatar"
            referrerPolicy="no-referrer"
          />
        </div>
      </header>

      <div className="mb-6">
        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">
          RECIPIENT
        </label>
        <div className="relative group">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
            <Search className="w-5 h-5" />
          </div>
          <input
            autoComplete="off"
            className="w-full h-14 pl-12 pr-4 bg-gray-50 rounded-xl border border-transparent focus:ring-2 focus:ring-emerald-500/20 focus:border-[#006c49] focus:bg-white transition-all text-sm text-gray-900 placeholder-gray-400"
            id="recipient-id"
            value={recipient}
            onChange={(e) => {
              setRecipient(e.target.value);
              if (e.target.value === '') setRecipientId('');
            }}
            placeholder="Account ID or name"
            type="text"
          />
        </div>

        <div className="mt-4">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2 ml-1">
            Quick Contacts
          </p>
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
            {QUICK_CONTACTS.map((contact) => (
              <button
                key={contact.id}
                type="button"
                className="flex-shrink-0 flex flex-col items-center gap-1 group bg-transparent border-none outline-none cursor-pointer"
                onClick={() => handleSelectContact(contact.name, contact.id)}
              >
                <div className={`w-11 h-11 rounded-full ${contact.bg} flex items-center justify-center font-bold text-xs transition-transform group-hover:scale-105 duration-200 shadow-sm`}>
                  {contact.initials}
                </div>
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mt-0.5">
                  {contact.name.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center mb-8 py-4">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">
          AMOUNT TO SEND
        </span>
        <div className="flex items-baseline justify-center text-[#006c49]">
          <span className="text-2xl md:text-3xl font-bold opacity-60 mr-1.5">{currencySymbol}</span>
          <span className="text-3xl md:text-4xl font-bold tracking-tight">{amountStr}</span>
        </div>
        <p className={`text-xs mt-2 ${isOverdrawn ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
          {isOverdrawn ? 'Insufficient funds available' : `Available: ${currencySymbol}${availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        </p>

        {transferError && !showConfirm && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium max-w-sm w-full text-center">
            {transferError}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto mb-8">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            onClick={() => handleAppendValue(digit)}
            className="h-14 rounded-xl text-lg font-bold text-gray-800 bg-gray-50 hover:bg-gray-100/80 active:bg-gray-200/50 active:scale-95 transition-all flex items-center justify-center"
          >
            {digit}
          </button>
        ))}
        <button
          onClick={() => handleAppendValue('.')}
          className="h-14 rounded-xl text-lg font-bold text-gray-800 bg-gray-50 hover:bg-gray-100/80 active:bg-gray-200/50 active:scale-95 transition-all flex items-center justify-center"
        >
          .
        </button>
        <button
          onClick={() => handleAppendValue('0')}
          className="h-14 rounded-xl text-lg font-bold text-gray-800 bg-gray-50 hover:bg-gray-100/80 active:bg-gray-200/50 active:scale-95 transition-all flex items-center justify-center"
        >
          0
        </button>
        <button
          onClick={handleBackspace}
          className="h-14 rounded-xl text-gray-600 bg-gray-50 hover:bg-gray-100/80 active:bg-gray-200/50 active:scale-95 transition-all flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75L14.25 12m0 0l2.25 2.25M14.25 12l2.25-2.25M14.25 12L12 14.25m-2.58 4.92l-6.375-6.375a1.125 1.125 0 010-1.59L9.42 4.83c.211-.211.498-.33.796-.33H19.5a2.25 2.25 0 012.25 2.25v10.5a2.25 2.25 0 01-2.25 2.25h-9.284c-.298 0-.585-.119-.796-.33z" />
          </svg>
        </button>
      </div>

      <div className="max-w-sm mx-auto">
        <button
          onClick={handleContinue}
          className="w-full py-3.5 bg-[#006c49] text-white rounded-xl font-semibold shadow-lg hover:shadow-emerald-700/10 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-sm"
        >
          <Send className="w-4 h-4" />
          <span>Continue</span>
        </button>
      </div>

      <AnimatePresence>
        {showConfirm && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isSending) setShowConfirm(false);
              }}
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
              <h2 className="text-lg font-bold text-gray-900 text-center mb-6">Confirm Transaction</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-[#006c49]">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">FROM</p>
                      <p className="text-sm text-gray-900 font-semibold">Ledger Vault</p>
                    </div>
                  </div>
                  <p className="font-mono text-xs text-gray-500">...{user.accountIdentifier.slice(-4)}</p>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-[#006c49]">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">TO</p>
                      <p className="text-sm text-gray-900 font-semibold">{recipient}</p>
                    </div>
                  </div>
                  <p className="font-mono text-xs text-gray-500">{recipientId || 'ID-GEN-LE-001'}</p>
                </div>

                <div className="p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex flex-col items-center">
                  <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-widest mb-1">TOTAL TRANSFER</p>
                  <p className="text-2xl font-bold text-emerald-950 font-mono">
                    {currencySymbol}
                    {currentAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <div className="flex justify-between w-full mt-4 border-t border-emerald-500/10 pt-3 text-xs">
                    <span className="text-emerald-800">Transaction Fee</span>
                    <span className="text-emerald-950 font-bold font-mono">0.00 INR</span>
                  </div>
                </div>

                <div className="pt-4 flex flex-col gap-3">
                  {transferError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      <p className="font-semibold">Transfer cannot continue</p>
                      <p className="mt-1 text-xs leading-relaxed">{transferError}</p>
                    </div>
                  )}
                  <button
                    disabled={isSending}
                    onClick={handleConfirmAndSend}
                    className={`w-full py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 text-sm text-white transition-all ${isSuccess ? 'bg-emerald-600' : 'bg-[#006c49] hover:opacity-95'}`}
                  >
                    {isSending ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        <span>Sending...</span>
                      </>
                    ) : isSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-white" />
                        <span>Success!</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-white" />
                        <span>Confirm and Send</span>
                      </>
                    )}
                  </button>
                  {!isSending && !transferError && (
                    <button
                      onClick={() => setShowConfirm(false)}
                      className="w-full py-2.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
                    >
                      Cancel &amp; Edit
                    </button>
                  )}
                  {transferError && !isSending && (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => {
                          setTransferError('');
                          setShowConfirm(false);
                        }}
                        className="w-full py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        Cancel transfer
                      </button>
                      <button
                        onClick={() => setTransferError('')}
                        className="w-full py-2.5 rounded-xl bg-[#006c49] text-white text-xs font-semibold hover:opacity-95 transition-colors"
                      >
                        Edit details
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
