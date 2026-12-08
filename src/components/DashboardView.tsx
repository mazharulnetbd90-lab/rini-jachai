import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Layers,
  XCircle,
} from 'lucide-react';
import type {BranchData, LoanVisitRecord} from '../types';
import {
  formatDateDisplay,
  getMonthLabelBn,
  getRecordMonthKey,
  toBnDigits,
} from '../lib/dateUtils';

interface DashboardViewProps {
  branch: BranchData;
  currentMonthKey: string;
  onNavigateVisitForm: () => void;
  onNavigateList: () => void;
  onToggleApprove: (visitId: string) => Promise<void>;
}

const AnimatedBnNumber: React.FC<{value: number; duration?: number}> = ({
  value,
  duration = 700,
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = value;
    if (startVal === endVal) {
      setDisplayValue(endVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic for smooth deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = endVal;
        setDisplayValue(endVal);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return <>{toBnDigits(displayValue)}</>;
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  branch,
  currentMonthKey,
  onNavigateVisitForm,
  onNavigateList,
  onToggleApprove,
}) => {
  const activeVisits = useMemo(
    () => branch.visits.filter((v) => !v.deleted),
    [branch.visits]
  );

  const stats = useMemo(() => {
    const monthlyVisits = activeVisits.filter(
      (v) => getRecordMonthKey(v) === currentMonthKey
    );
    const monthlyTotal = monthlyVisits.length;
    const monthlyApproved = monthlyVisits.filter((v) => v.approved).length;
    const monthlyCancelled = Math.max(0, monthlyTotal - monthlyApproved);

    const allTotal = activeVisits.length;
    const allApproved = activeVisits.filter((v) => v.approved).length;
    const allCancelled = Math.max(0, allTotal - allApproved);

    return {
      monthlyTotal,
      monthlyApproved,
      monthlyCancelled,
      allTotal,
      allApproved,
      allCancelled,
    };
  }, [activeVisits, currentMonthKey]);

  const recentVisits = useMemo(() => activeVisits.slice(0, 6), [activeVisits]);

  return (
    <div className="space-y-8">
      {/* Header Row: ড্যাসবোর্ড বাম পাশে এবং সংস্থা ও শাখার নাম কোড বিপরীত (ডান) পাশে */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <h2 className="text-2xl font-bold text-slate-900">ড্যাসবোর্ড</h2>

        <div className="flex items-center gap-2.5 text-right bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm ml-auto">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 text-right">
            <p className="text-sm font-bold text-slate-900 truncate">
              {branch.branchInfo.orgName || '—'}
            </p>
            <p className="text-xs font-medium text-slate-600 truncate">
              {branch.branchInfo.branchName || '—'} · কোড:{' '}
              <span className="font-mono tabular-nums font-semibold text-emerald-800">
                {toBnDigits(branch.branchInfo.branchCode || '—')}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Current Month Section */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900">
            চলতি মাস ({getMonthLabelBn(currentMonthKey)})
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="col-span-2 sm:col-span-1 rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm border border-blue-500/30">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-blue-50">
                চলতি মাসে ঋণ যাচাই
              </p>
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4 text-white" />
              </div>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums">
              <AnimatedBnNumber value={stats.monthlyTotal} />
            </p>
          </div>

          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm border border-emerald-500/30">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-emerald-50">
                অনুমোদন
              </p>
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 text-white" />
              </div>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums">
              <AnimatedBnNumber value={stats.monthlyApproved} />
            </p>
          </div>

          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-rose-600 to-pink-700 text-white shadow-sm border border-rose-500/30">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-rose-50">
                বাতিল (ভিজিট থেকে অনুমোদন বাদ)
              </p>
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <XCircle className="w-4 h-4 text-white" />
              </div>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums">
              <AnimatedBnNumber value={stats.monthlyCancelled} />
            </p>
          </div>
        </div>
      </section>

      {/* Cumulative All-Time Section */}
      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">এই পর্যন্ত সর্বমোট</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="col-span-2 sm:col-span-1 rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-sm border border-violet-500/30">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-violet-50">
                এই পর্যন্ত ঋণ যাচাই
              </p>
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4 text-white" />
              </div>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums">
              <AnimatedBnNumber value={stats.allTotal} />
            </p>
          </div>

          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-teal-600 to-cyan-700 text-white shadow-sm border border-teal-500/30">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-teal-50">
                অনুমোদন
              </p>
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <BadgeCheck className="w-4 h-4 text-white" />
              </div>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums">
              <AnimatedBnNumber value={stats.allApproved} />
            </p>
          </div>

          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-amber-600 to-orange-700 text-white shadow-sm border border-amber-500/30">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-amber-50">
                বাতিল (ভিজিট থেকে অনুমোদন বাদ)
              </p>
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <Ban className="w-4 h-4 text-white" />
              </div>
            </div>
            <p className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums">
              <AnimatedBnNumber value={stats.allCancelled} />
            </p>
          </div>
        </div>
      </section>

      {/* Recent Visits */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">সাম্প্রতিক ঋণ যাচাইসমূহ</h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateVisitForm}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>যাচাই যুক্ত করুন</span>
            </button>
            {activeVisits.length > 0 && (
              <button
                type="button"
                onClick={onNavigateList}
                className="text-sm font-medium text-emerald-800 hover:text-emerald-900 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>সকল তালিকা দেখুন</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {recentVisits.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-600">
              এখনও কোনো ঋণ যাচাই তথ্য যুক্ত করা হয়নি।
            </p>
            <button
              type="button"
              onClick={onNavigateVisitForm}
              className="mt-4 min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>প্রথম ঋণ যাচাই যুক্ত করুন</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-3 px-4 whitespace-nowrap">ক্রমিক নং</th>
                  <th className="py-3 px-4 whitespace-nowrap">তারিখ</th>
                  <th className="py-3 px-4 whitespace-nowrap">গ্রাহকের নাম</th>
                  <th className="py-3 px-4 whitespace-nowrap">সমিতি</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">চাহিদা</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">অবস্থা / অনুমোদন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentVisits.map((v: LoanVisitRecord) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-emerald-900 whitespace-nowrap">
                      {v.serialNo ? toBnDigits(v.serialNo) : '—'}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateDisplay(v.date) || '—'}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {v.clientName || 'নাম উল্লেখ নেই'}
                      {v.clientCode ? (
                        <span className="ml-1.5 text-xs text-slate-500 font-mono tabular-nums">
                          ({toBnDigits(v.clientCode)})
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {toBnDigits(v.samityName || '') || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {v.loanDemand ? `${toBnDigits(v.loanDemand)} ৳` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleApprove(v.id)}
                        className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                          v.approved
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{v.approved ? 'অনুমোদিত' : 'অনুমোদন করুন'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
