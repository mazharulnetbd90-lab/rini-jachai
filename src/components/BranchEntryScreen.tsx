import React, {useState} from 'react';
import {ArrowRight, History, WifiOff} from 'lucide-react';
import type {BranchData, BranchInfo} from '../types';
import {toBnDigits} from '../lib/dateUtils';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {PWAInstallButton} from './PWAInstallButton';

interface BranchEntryScreenProps {
  savedBranches: BranchData[];
  initialInfo?: BranchInfo | null;
  onEnter: (info: Omit<BranchInfo, 'updatedAt'>) => Promise<void>;
  onCancel?: () => void;
}

export const BranchEntryScreen: React.FC<BranchEntryScreenProps> = ({
  savedBranches,
  initialInfo,
  onEnter,
  onCancel,
}) => {
  const isOnline = useOnlineStatus();
  const [orgName, setOrgName] = useState(initialInfo?.orgName || '');
  const [branchName, setBranchName] = useState(initialInfo?.branchName || '');
  const [branchCode, setBranchCode] = useState(initialInfo?.branchCode || '');
  const [managerName, setManagerName] = useState(initialInfo?.managerName || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !branchCode.trim()) {
      setError('সংস্থার নাম এবং শাখা কোড লিখুন।');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await onEnter({
        orgName: orgName.trim(),
        branchName: branchName.trim(),
        branchCode: branchCode.trim(),
        managerName: managerName.trim(),
      });
    } catch {
      setError('শাখায় প্রবেশ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSaved = async (branch: BranchData) => {
    setLoading(true);
    setError('');
    try {
      await onEnter({
        orgName: branch.branchInfo.orgName,
        branchName: branch.branchInfo.branchName,
        branchCode: branch.branchInfo.branchCode,
        managerName: branch.branchInfo.managerName,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <img
              src="/app-icon.png"
              alt="ঋনী যাচাই"
              className="w-11 h-11 rounded-xl object-cover shadow-sm shrink-0"
            />
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">ঋনী যাচাই</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
                <WifiOff className="w-3.5 h-3.5" />
                অফলাইন
              </span>
            )}
            <PWAInstallButton />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900">শাখার তথ্য দিয়ে প্রবেশ করুন</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                সংস্থার নাম
              </label>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="উদাহরণ: আশা / ব্যুরো বাংলাদেশ / টিএমএসএস"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  শাখার নাম
                </label>
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="শাখার নাম লিখুন"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  শাখা কোড
                </label>
                <input
                  type="text"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  placeholder="শাখা কোড লিখুন"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                শাখা ব্যবস্থাপক এর নাম
              </label>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="শাখা ব্যবস্থাপকের পূর্ণ নাম"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <span>{loading ? 'প্রবেশ করা হচ্ছে...' : 'প্রবেশ করুন'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>
        </div>

        {savedBranches.length > 0 && (
          <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
              <History className="w-4 h-4 text-slate-500" />
              <span>পূর্বে ব্যবহৃত শাখাসমূহ</span>
            </div>
            <div className="divide-y divide-slate-100">
              {savedBranches.map((b) => {
                const count = b.visits.filter((v) => !v.deleted).length;
                return (
                  <button
                    key={b.key}
                    type="button"
                    disabled={loading}
                    onClick={() => handleSelectSaved(b)}
                    className="w-full py-3 px-2 flex items-center justify-between text-left hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {b.branchInfo.orgName} — {b.branchInfo.branchName || 'শাখা'}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        কোড: {b.branchInfo.branchCode} · ব্যবস্থাপক: {b.branchInfo.managerName || '—'} · ভিজিট: {toBnDigits(count)} টি
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
