import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Wallet, Lock, Eye, EyeOff, User, ShieldCheck, ShieldAlert, Fingerprint, Key } from 'lucide-react';
import { UserAccount } from '../types';

interface LoginScreenProps {
  onLoginSuccess: (username: string, password: string) => Promise<void>;
  onNavigateToRegister: () => void;
  currentUser: UserAccount | null;
}

export default function LoginScreen({ onLoginSuccess, onNavigateToRegister, currentUser }: LoginScreenProps) {
  const [username, setUsername] = useState(currentUser?.username || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    try {
      setError('');
      setIsSubmitting(true);
      await onLoginSuccess(username.trim(), password);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Unable to log in');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBiometricLogin = () => {
    alert('Use password sign-in for backend authentication.');
  };

  return (
    <div className="relative w-full max-w-[440px] z-10 px-4">
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-700/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="flex flex-col items-center mb-8">
        <div className="w-14 h-14 bg-[#006c49] rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-900/20">
          <Wallet className="text-white w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-[#006c49] tracking-tight">Ledger</h1>
        <p className="text-sm text-gray-500 mt-1">Secure financial management</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white rounded-2xl p-6 md:p-8 shadow-xl shadow-gray-200/50 border border-gray-100"
      >
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Welcome back</h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-lg text-xs flex items-center gap-2 border border-red-100">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block" htmlFor="username">
              Username
            </label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#006c49] transition-colors">
                <User className="w-5 h-5" />
              </div>
              <input
                className="w-full pl-[46px] pr-4 py-3 bg-gray-50 border border-transparent rounded-lg text-sm focus:bg-white focus:border-[#006c49] focus:ring-2 focus:ring-emerald-500/20 transition-all outline-none text-gray-900 placeholder-gray-400"
                id="username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block" htmlFor="password">
                Password
              </label>
              <button
                type="button"
                className="text-xs font-semibold text-[#006c49] hover:underline"
                onClick={() => alert('Forgot password helper: Try "12345678" or create a new account!')}
              >
                Forgot?
              </button>
            </div>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#006c49] transition-colors">
                <Lock className="w-5 h-5" />
              </div>
              <input
                className="w-full pl-[46px] pr-12 py-3 bg-gray-50 border border-transparent rounded-lg text-sm focus:bg-white focus:border-[#006c49] focus:ring-2 focus:ring-emerald-500/20 transition-all outline-none text-gray-900 placeholder-gray-400"
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            disabled={isSubmitting}
            className="w-full bg-[#006c49] text-white font-medium py-3 rounded-lg shadow-lg shadow-emerald-700/20 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 mt-6 text-sm"
            type="submit"
          >
            {isSubmitting ? 'Logging in...' : 'Log in'}
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-100"></div>
          </div>
          <div className="relative flex justify-center text-xs font-semibold">
            <span className="px-3 bg-white text-gray-400 uppercase tracking-widest">or continue with</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleBiometricLogin}
            className="flex items-center justify-center gap-2 py-2.5 px-3 border border-gray-200 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-700 transition-all"
          >
            <Key className="w-4 h-4 text-emerald-600" />
            Passkey
          </button>
          <button
            type="button"
            onClick={handleBiometricLogin}
            className="flex items-center justify-center gap-2 py-2.5 px-3 border border-gray-200 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-700 transition-all"
          >
            <Fingerprint className="w-4 h-4 text-emerald-600" />
            Biometric
          </button>
        </div>
      </motion.div>

      <p className="text-center mt-6 text-sm text-gray-500">
        Don't have an account?{' '}
        <button onClick={onNavigateToRegister} className="text-[#006c49] font-semibold hover:underline bg-transparent border-none p-0 cursor-pointer">
          Create an account
        </button>
      </p>

      <div className="mt-8 flex justify-center items-center gap-6 opacity-50">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>256-bit AES</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>SIPC Insured</span>
        </div>
      </div>
    </div>
  );
}
