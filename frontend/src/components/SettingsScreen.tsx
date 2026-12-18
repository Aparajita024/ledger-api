import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Shield, Key, Info, LogOut, Copy, Check, DollarSign, RefreshCw, Smartphone } from 'lucide-react';
import { UserAccount } from '../types';

interface SettingsScreenProps {
  user: UserAccount;
  onUpdateUser: (updated: UserAccount) => void;
  onLogout: () => void;
}

export default function SettingsScreen({ user, onUpdateUser, onLogout }: SettingsScreenProps) {
  const [copied, setCopied] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const handleCopy = () => {
    navigator.clipboard.writeText(user.accountIdentifier);
    setCopied(true);
    setToastMessage('Account Identifier copied to clipboard');
    setShowToast(true);
    setTimeout(() => {
      setCopied(false);
      setShowToast(false);
    }, 2000);
  };

  const toggleCurrencyPreference = () => {
    onUpdateUser({
      ...user,
      currencyPreference: 'INR',
    });
    setToastMessage('Preferred currency is INR');
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  const toggle2FA = () => {
    onUpdateUser({
      ...user,
      twoFactorEnabled: !user.twoFactorEnabled,
    });
    setToastMessage(`2FA ${!user.twoFactorEnabled ? 'enabled' : 'disabled'}`);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      alert('Password must be at least 8 characters long.');
      return;
    }
    setNewPassword('');
    setShowPasswordModal(false);
    setToastMessage('Secure password updated successfully');
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  return (
    <div className="w-full max-w-[1140px] mx-auto pb-12 animate-in fade-in duration-300">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-1">Account Settings</h2>
        <p className="text-xs text-gray-400">Manage your secure personal information and identifiers.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="col-span-12 md:col-span-8 bg-white p-6 rounded-2xl shadow-[0_4px_20px_0_rgba(86,94,116,0.03)] border border-gray-100">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center text-[#006c49]">
                <User className="w-7 h-7" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">OWNER NAME</p>
                <p className="text-lg font-bold text-gray-900">{user.ownerName}</p>
              </div>
              <div className="ml-auto">
                <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full font-bold text-[9px] uppercase tracking-wider border border-emerald-100">
                  Verified
                </span>
              </div>
            </div>

            <div className="h-[1px] bg-gray-50 w-full"></div>

            <div className="relative group">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">ACCOUNT IDENTIFIER</p>
              <div className="flex items-center justify-between bg-gray-50 p-3 rounded-xl border border-transparent group-hover:border-gray-200 transition-all">
                <code className="font-mono text-xs text-gray-700 select-all">{user.accountIdentifier}</code>
                <button
                  className="flex items-center gap-1 text-[#006c49] hover:bg-emerald-50 px-2.5 py-1.5 rounded-lg transition-all active:scale-90 border-none bg-transparent cursor-pointer"
                  onClick={handleCopy}
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span className="text-[10px] font-bold uppercase tracking-wider">Copy</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-12 md:col-span-4 bg-white p-6 rounded-2xl shadow-[0_4px_20px_0_rgba(86,94,116,0.03)] border border-gray-100 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-base font-bold text-gray-900 mb-4">Security &amp; Preferences</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-50">
                <div className="flex items-center gap-2.5 text-xs text-gray-700 font-semibold">
                  <Shield className="w-4.5 h-4.5 text-[#006c49]" />
                  <span>2FA Enabled</span>
                </div>
                <button
                  onClick={toggle2FA}
                  className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                    user.twoFactorEnabled ? 'bg-[#006c49]' : 'bg-gray-300'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-200 ease-in-out ${
                      user.twoFactorEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  ></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-50">
                <div className="flex items-center gap-2.5 text-xs text-gray-700 font-semibold">
                  <Key className="w-4.5 h-4.5 text-gray-400" />
                  <span>Password</span>
                </div>
                <button
                  onClick={() => setShowPasswordModal(true)}
                  className="text-[10px] font-bold text-[#006c49] hover:underline cursor-pointer bg-transparent border-none"
                >
                  UPDATE
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-50">
                <div className="flex items-center gap-2.5 text-xs text-gray-700 font-semibold">
                  <RefreshCw className="w-4.5 h-4.5 text-[#006c49]" />
                  <span>Display Currency</span>
                </div>
                <button
                  onClick={toggleCurrencyPreference}
                  className="px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer active:scale-95"
                >
                  INR
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-12">
          <div className="bg-blue-50/40 p-4 rounded-2xl flex items-start gap-3 border border-blue-100">
            <Info className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-blue-900 font-bold">Read-Only Information</p>
              <p className="text-xs text-blue-800/80 mt-1 leading-relaxed">
                Account identifiers and owner names are managed at the institutional level to secure bank-grade integrity. These values cannot be modified directly within this client dashboard.
              </p>
            </div>
          </div>
        </div>

        <div className="col-span-12 mt-8 flex flex-col items-center">
          <button
            onClick={onLogout}
            className="w-full max-w-md group flex items-center justify-center gap-2 py-3.5 border-2 border-red-600 text-red-600 font-semibold rounded-xl hover:bg-red-50 transition-all active:scale-[0.99] cursor-pointer text-sm"
          >
            <LogOut className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            <span>Log out</span>
          </button>
          <p className="mt-4 text-xs text-gray-400 opacity-60">Version 2.4.0 (Stable)</p>
        </div>
      </div>

      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setShowPasswordModal(false)}></div>
          <div className="bg-white rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm border border-gray-100">
            <h3 className="text-base font-bold text-gray-900 mb-4">Update Password</h3>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase block mb-1">New Secure Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:border-[#006c49] outline-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#006c49] text-white rounded-lg text-xs font-semibold hover:opacity-95 flex-1"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div
        className={`fixed bottom-24 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-2.5 rounded-full text-xs shadow-lg transition-all duration-300 z-50 flex items-center gap-2 ${
          showToast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <Check className="w-4 h-4 text-emerald-400" />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
}
