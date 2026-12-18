import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Wallet, Lock, Eye, EyeOff, User, DollarSign, Shield, ArrowRight, Server, Key } from 'lucide-react';
import { UserAccount } from '../types';

interface RegistrationScreenProps {
  onRegisterSuccess: (ownerName: string, password: string, initialBalance: number) => Promise<void>;
  onNavigateToLogin: () => void;
}

export default function RegistrationScreen({ onRegisterSuccess, onNavigateToLogin }: RegistrationScreenProps) {
  const [ownerName, setOwnerName] = useState('');
  const [password, setPassword] = useState('');
  const [initialBalance, setInitialBalance] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim()) {
      setError('Owner name is required');
      return;
    }
    if (!password.trim()) {
      setError('Password is required');
      return;
    }
    if (password.length < 8) {
      setError('Secure password must be at least 8 characters');
      return;
    }

    const startingBalance = parseFloat(initialBalance) || 0.00;

    try {
      setError('');
      setIsSubmitting(true);
      await onRegisterSuccess(ownerName.trim(), password, startingBalance);
    } catch (registerError) {
      setError(registerError instanceof Error ? registerError.message : 'Unable to create account');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full max-w-[480px] z-10 px-4">
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#10b981]/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      <header className="mb-6 text-center">
        <div className="flex items-center justify-center mb-3">
          <div className="bg-[#10b981] p-2.5 rounded-xl shadow-sm">
            <Wallet className="text-white w-8 h-8" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Ledger</h1>
        <p className="text-sm text-gray-500 mt-1">Start managing your personal wealth today.</p>
      </header>

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white/80 backdrop-blur-md rounded-2xl p-6 md:p-8 shadow-xl shadow-gray-200/40 border border-gray-100"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-xs font-medium border border-red-100">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block px-1" htmlFor="owner-name">
              Owner Name
            </label>
            <div className="relative flex items-center bg-gray-50 rounded-lg border border-transparent transition-all duration-200 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-[#10b981] focus-within:bg-white">
              <User className="absolute left-3.5 text-gray-400 w-5 h-5" />
              <input
                className="w-full bg-transparent border-none focus:ring-0 py-3 pl-12 pr-4 text-sm text-gray-900 placeholder-gray-400/80 outline-none"
                id="owner-name"
                name="owner-name"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Enter full name"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block px-1" htmlFor="password">
              Secure Password
            </label>
            <div className="relative flex items-center bg-gray-50 rounded-lg border border-transparent transition-all duration-200 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-[#10b981] focus-within:bg-white">
              <Lock className="absolute left-3.5 text-gray-400 w-5 h-5" />
              <input
                className="w-full bg-transparent border-none focus:ring-0 py-3 pl-12 pr-12 text-sm text-gray-900 placeholder-gray-400/80 outline-none"
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                required
              />
              <button
                type="button"
                className="absolute right-3.5 text-gray-400 hover:text-emerald-700 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block" htmlFor="initial-balance">
                Initial Balance
              </label>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Optional</span>
            </div>
            <div className="relative flex items-center bg-gray-50 rounded-lg border border-transparent transition-all duration-200 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-[#10b981] focus-within:bg-white">
              <DollarSign className="absolute left-3.5 text-gray-400 w-5 h-5" />
              <input
                className="w-full bg-transparent border-none focus:ring-0 py-3 pl-12 pr-16 text-sm text-gray-900 placeholder-gray-400/80 outline-none font-mono"
                id="initial-balance"
                name="initial-balance"
                type="number"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
              />
              <span className="absolute right-3.5 font-semibold text-gray-400 text-xs">INR</span>
            </div>
            <p className="text-[11px] text-gray-400 px-1 leading-relaxed">
              This will be your starting vault balance. You can adjust this later in settings.
            </p>
          </div>

          <div className="pt-2">
            <button
              disabled={isSubmitting}
              className="w-full bg-[#006c49] text-white font-semibold py-3.5 rounded-lg shadow-lg shadow-emerald-700/20 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-sm"
              type="submit"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3 py-2">
            <div className="h-[1px] flex-grow bg-gray-100"></div>
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Already a member?</span>
            <div className="h-[1px] flex-grow bg-gray-100"></div>
          </div>

          <button
            type="button"
            onClick={onNavigateToLogin}
            className="block w-full text-center text-sm text-[#006c49] font-semibold hover:underline bg-transparent border-none p-0 cursor-pointer"
          >
            Sign in to existing vault
          </button>
        </form>
      </motion.section>

      <footer className="mt-6 grid grid-cols-3 gap-2 opacity-60">
        <div className="flex flex-col items-center text-center gap-1">
          <Shield className="w-5 h-5 text-gray-500" />
          <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tighter">Bank-grade</span>
        </div>
        <div className="flex flex-col items-center text-center gap-1">
          <Server className="w-5 h-5 text-gray-500" />
          <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tighter">End-to-end</span>
        </div>
        <div className="flex flex-col items-center text-center gap-1">
          <Key className="w-5 h-5 text-gray-500" />
          <span className="text-[10px] font-bold text-gray-600 uppercase tracking-tighter">Zero-knowledge</span>
        </div>
      </footer>

      <div className="mt-6 rounded-xl overflow-hidden h-32 relative group shadow-inner">
        <img
          className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCiybUkukuq1LE1MjmqDH4r3I2bGBcXUQnd7YmtWJXajPeAWXEiBd8J8luYKbTNDiCBIM9UCIJlsOiuKdGHIo-uWWPodhh3yyLbh_jJ0kBHMzwl3rDIzd_CEmq378NgcGslhjOjSqZDuaT9rCTx23nMCXPPb1MGr1wuzQS3fdsDnmdWhPaiHU8K0Qcaqyf_mdD48e34HDu7D4W1C979XSTFE4QtFX2M8Rh4f6UpbShKK7kmxPjKfbzy"
          alt="Premium 3D Emerald render"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-50/90 to-transparent"></div>
      </div>
    </div>
  );
}
