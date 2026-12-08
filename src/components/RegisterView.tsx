import React, {useMemo, useRef, useState} from 'react';
import {FileSpreadsheet, FileText, Printer, RotateCcw} from 'lucide-react';
import type {BranchData} from '../types';
import {formatDateDisplay, isDateInRange, toBnDigits} from '../lib/dateUtils';
import {downloadPdfFromElement, downloadRegisterExcel} from '../lib/exportUtils';

interface RegisterViewProps {
  branch: BranchData;
}

export const RegisterView: React.FC<RegisterViewProps> = ({branch}) => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [busyPdf, setBusyPdf] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const filteredVisits = useMemo(() => {
    return branch.visits
      .filter((v) => !v.deleted)
      .filter((v) => isDateInRange(v.date, fromDate, toDate));
  }, [branch.visits, fromDate, toDate]);

  const handleDownloadPdf = async () => {
    if (!printRef.current) return;
    setBusyPdf(true);
    try {
      await downloadPdfFromElement(
        printRef.current,
        `ঋণ_যাচাই_রেজিষ্ট্রার_${branch.branchInfo.branchName || 'শাখা'}.pdf`,
        'landscape'
      );
    } finally {
      setBusyPdf(false);
    }
  };

  const handleDownloadExcel = () => {
    downloadRegisterExcel(
      filteredVisits,
      branch.branchInfo.orgName,
      branch.branchInfo.branchName,
      fromDate,
      toDate
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Filter & Export Controls */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">তারিখ থেকে</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">তারিখ পর্যন্ত</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-700 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>সকল তারিখ</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busyPdf}
              onClick={handleDownloadPdf}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>{busyPdf ? 'তৈরি হচ্ছে...' : 'PDF ডাউনলোড (A4)'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-700 bg-white hover:bg-emerald-50 text-emerald-900 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel ডাউনলোড (A4)</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট</span>
            </button>
          </div>
        </div>
      </div>

      {/* On-screen Responsive Table */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 text-center border-b border-slate-200">
          <div className="text-lg font-bold text-slate-900">{branch.branchInfo.orgName}</div>
          {branch.branchInfo.branchName && (
            <div className="text-sm font-medium text-slate-700 mt-0.5">
              {branch.branchInfo.branchName}
            </div>
          )}
          <div className="text-base font-semibold text-emerald-900 mt-1">
            ঋণ যাচাই এর তালিকা
          </div>
          {(fromDate || toDate) && (
            <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              {fromDate ? formatDateDisplay(fromDate) : 'শুরু'} থেকে{' '}
              {toDate ? formatDateDisplay(toDate) : 'বর্তমান'}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <th className="py-3 px-3 text-center border-r border-slate-200 whitespace-nowrap">ক্রমিক নং</th>
                <th className="py-3 px-3 text-left border-r border-slate-200 whitespace-nowrap">কর্মীর নাম</th>
                <th className="py-3 px-3 text-left border-r border-slate-200 whitespace-nowrap">তারিখ</th>
                <th className="py-3 px-3 text-left border-r border-slate-200 whitespace-nowrap">সমিতির নাম</th>
                <th className="py-3 px-3 text-left border-r border-slate-200 whitespace-nowrap">সমিতি কোড</th>
                <th className="py-3 px-3 text-left border-r border-slate-200 whitespace-nowrap">গ্রাহকের নাম</th>
                <th className="py-3 px-3 text-left border-r border-slate-200 whitespace-nowrap">কোড</th>
                <th className="py-3 px-3 text-left border-r border-slate-200 whitespace-nowrap">স্বামী/পিতার নাম</th>
                <th className="py-3 px-3 text-right border-r border-slate-200 whitespace-nowrap">চাহিদা</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">প্রকল্প</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredVisits.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    নির্বাচিত তারিখের মধ্যে কোনো ঋণ যাচাই পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredVisits.map((v, idx) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums font-semibold text-emerald-900 border-r border-slate-100 whitespace-nowrap">
                      {v.serialNo ? toBnDigits(v.serialNo) : toBnDigits(idx + 1)}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-100 whitespace-nowrap">{toBnDigits(v.officerNamePin || '') || '—'}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums border-r border-slate-100 whitespace-nowrap">
                      {formatDateDisplay(v.date) || '—'}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-100 whitespace-nowrap">{toBnDigits(v.samityName || '') || '—'}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums border-r border-slate-100 whitespace-nowrap">{toBnDigits(v.samityCode || '') || '—'}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 border-r border-slate-100 whitespace-nowrap">{v.clientName || '—'}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums border-r border-slate-100 whitespace-nowrap">{toBnDigits(v.clientCode || '') || '—'}</td>
                    <td className="py-2.5 px-3 border-r border-slate-100 whitespace-nowrap">{v.husbandOrFatherName || '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums border-r border-slate-100 whitespace-nowrap">
                      {v.loanDemand ? `${toBnDigits(v.loanDemand)} ৳` : '—'}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">{toBnDigits(v.projectName || '') || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Offscreen / Print-Only A4 Landscape Register Container (Pure #hex CSS for html2canvas) */}
      <div className="fixed -left-[9999px] top-0 print-only-root" aria-hidden="true">
        <div
          ref={printRef}
          style={{
            minWidth: '1123px',
            minHeight: '794px',
            backgroundColor: '#ffffff',
            color: '#0f172a',
            padding: '24px 28px',
            boxSizing: 'border-box',
            fontFamily: '"Noto Sans Bengali", "Hind Siliguri", "Plus Jakarta Sans", sans-serif',
          }}
        >
          <div style={{textAlign: 'center', marginBottom: '14px'}}>
            {branch.branchInfo.orgLogo && (
              <div style={{marginBottom: '4px', display: 'flex', justifyContent: 'center'}}>
                <img
                  src={branch.branchInfo.orgLogo}
                  alt="সংস্থার লোগো"
                  style={{maxHeight: '46px', maxWidth: '160px', objectFit: 'contain'}}
                />
              </div>
            )}
            <div style={{fontSize: '18px', fontWeight: 700, color: '#0f172a'}}>
              {branch.branchInfo.orgName}
            </div>
            {branch.branchInfo.branchName && (
              <div style={{fontSize: '13px', fontWeight: 600, color: '#0f172a', marginTop: '2px'}}>
                {branch.branchInfo.branchName}
              </div>
            )}
            <div style={{fontSize: '15px', fontWeight: 700, color: '#0f172a', marginTop: '4px'}}>
              ঋণ যাচাই এর তালিকা
            </div>
            {(fromDate || toDate) && (
              <div style={{fontSize: '11px', color: '#475569', marginTop: '2px'}}>
                {fromDate ? formatDateDisplay(fromDate) : 'শুরু'} থেকে{' '}
                {toDate ? formatDateDisplay(toDate) : 'বর্তমান'}
              </div>
            )}
          </div>

          <table style={{width: '100%', borderCollapse: 'collapse', fontSize: '11px'}}>
            <thead>
              <tr style={{backgroundColor: '#ffffff'}}>
                {[
                  'ক্রমিক নং',
                  'কর্মীর নাম',
                  'তারিখ',
                  'সমিতির নাম',
                  'সমিতি কোড',
                  'গ্রাহকের নাম',
                  'কোড',
                  'স্বামী/পিতার নাম',
                  'চাহিদা',
                  'প্রকল্প',
                ].map((head) => (
                  <th
                    key={head}
                    style={{
                      border: '1px solid #94a3b8',
                      padding: '6px 6px',
                      textAlign: 'left',
                      fontWeight: 700,
                      color: '#0f172a',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredVisits.map((v, idx) => (
                <tr key={v.id}>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'center', fontWeight: 600, whiteSpace: 'nowrap'}}>
                    {v.serialNo ? toBnDigits(v.serialNo) : toBnDigits(idx + 1)}
                  </td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', whiteSpace: 'nowrap'}}>{toBnDigits(v.officerNamePin)}</td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', whiteSpace: 'nowrap'}}>
                    {formatDateDisplay(v.date)}
                  </td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', whiteSpace: 'nowrap'}}>{toBnDigits(v.samityName)}</td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', whiteSpace: 'nowrap'}}>{toBnDigits(v.samityCode)}</td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', fontWeight: 600, whiteSpace: 'nowrap'}}>
                    {v.clientName}
                  </td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', whiteSpace: 'nowrap'}}>{toBnDigits(v.clientCode)}</td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', whiteSpace: 'nowrap'}}>{v.husbandOrFatherName}</td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', textAlign: 'right', whiteSpace: 'nowrap'}}>
                    {v.loanDemand ? `${toBnDigits(v.loanDemand)} ৳` : ''}
                  </td>
                  <td style={{border: '1px solid #cbd5e1', padding: '5px 6px', whiteSpace: 'nowrap'}}>{toBnDigits(v.projectName)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
