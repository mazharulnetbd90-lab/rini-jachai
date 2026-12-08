import React, {useMemo, useRef, useState} from 'react';
import {
  Check,
  Edit3,
  Eye,
  FileDown,
  FileText,
  Printer,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type {BranchData, LoanVisitRecord} from '../types';
import {formatDateDisplay, toBnDigits, toEnDigits} from '../lib/dateUtils';
import {
  downloadClientWordDoc,
  downloadPdfFromElement,
  sharePdfFromElement,
} from '../lib/exportUtils';
import {A4ClientSheet} from './A4ClientSheet';

interface VisitListViewProps {
  branch: BranchData;
  onEdit: (record: LoanVisitRecord) => void;
  onDelete: (visitId: string) => Promise<void>;
  onToggleApprove: (visitId: string) => Promise<void>;
}

export const VisitListView: React.FC<VisitListViewProps> = ({
  branch,
  onEdit,
  onDelete,
  onToggleApprove,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [previewRecord, setPreviewRecord] = useState<LoanVisitRecord | null>(null);
  const [actionRecord, setActionRecord] = useState<LoanVisitRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState('');
  const offscreenRef = useRef<HTMLDivElement>(null);
  const modalSheetRef = useRef<HTMLDivElement>(null);

  const activeVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qEn = toEnDigits(q);
    return branch.visits
      .filter((v) => !v.deleted)
      .filter((v) => {
        if (!q) return true;
        return (
          v.clientName.toLowerCase().includes(q) ||
          v.clientCode.toLowerCase().includes(q) ||
          v.samityName.toLowerCase().includes(q) ||
          v.samityCode.toLowerCase().includes(q) ||
          v.officerNamePin.toLowerCase().includes(q) ||
          toEnDigits(v.serialNo || '').toLowerCase().includes(qEn)
        );
      });
  }, [branch.visits, searchQuery]);

  const waitNextFrame = () =>
    new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

  const handleDownloadPdf = async (visit: LoanVisitRecord) => {
    setBusyId(visit.id);
    setActionRecord(visit);
    await waitNextFrame();
    try {
      if (offscreenRef.current) {
        const safeClient = (visit.clientName || visit.clientCode || 'client').replace(/[\\/:*?"<>|]/g, '_');
        await downloadPdfFromElement(offscreenRef.current, `ঋণ_যাচাই_${safeClient}.pdf`, 'portrait');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSharePdf = async (visit: LoanVisitRecord) => {
    setBusyId(visit.id);
    setActionRecord(visit);
    await waitNextFrame();
    try {
      if (offscreenRef.current) {
        const safeClient = (visit.clientName || visit.clientCode || 'client').replace(/[\\/:*?"<>|]/g, '_');
        const outcome = await sharePdfFromElement(
          offscreenRef.current,
          `ঋণ_যাচাই_${safeClient}.pdf`,
          `ঋণ যাচাই তথ্য - ${visit.clientName || visit.clientCode || 'গ্রাহক'}`
        );
        if (outcome === 'downloaded') {
          setShareNote('সরাসরি শেয়ার সমর্থিত না হওয়ায় PDF ফাইল ডাউনলোড করা হয়েছে।');
          setTimeout(() => setShareNote(''), 4000);
        }
      }
    } catch {
      // User cancelled native share sheet
    } finally {
      setBusyId(null);
    }
  };

  const handleDirectPrint = async (visit: LoanVisitRecord) => {
    setActionRecord(visit);
    await waitNextFrame();
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Search Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="গ্রাহকের নাম, কোড, সমিতি বা কর্মীর নাম দিয়ে খুঁজুন..."
            className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
          />
        </div>
        {shareNote && (
          <div className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
            {shareNote}
          </div>
        )}
      </div>

      {/* Main List Table */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 text-center border-b border-slate-200">
          <div className="text-lg font-bold text-slate-900">{branch.branchInfo.orgName}</div>
          <div className="text-sm font-medium text-slate-700 mt-0.5">
            শাখার নাম: {branch.branchInfo.branchName || '—'}
          </div>
          <div className="text-base font-semibold text-emerald-900 mt-1">
            ঋণ যাচাই এর তালিকা
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <th className="py-3 px-3 text-center whitespace-nowrap">ক্রমিক নং</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">কর্মীর নাম</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">তারিখ</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">সমিতির নাম</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">সমিতি কোড</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">গ্রাহকের নাম</th>
                <th className="py-3 px-3 text-left whitespace-nowrap">কোড</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">অনুমোদন</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeVisits.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    কোনো ঋণ যাচাই তথ্য পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                activeVisits.map((v, idx) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 text-center font-mono tabular-nums font-semibold text-emerald-900 whitespace-nowrap">
                      {v.serialNo ? toBnDigits(v.serialNo) : toBnDigits(idx + 1)}
                    </td>
                    <td className="py-3 px-3 text-slate-800 whitespace-nowrap">{toBnDigits(v.officerNamePin || '') || '—'}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateDisplay(v.date) || '—'}
                    </td>
                    <td className="py-3 px-3 text-slate-800 whitespace-nowrap">{toBnDigits(v.samityName || '') || '—'}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">{toBnDigits(v.samityCode || '') || '—'}</td>
                    <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">{v.clientName || '—'}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">{toBnDigits(v.clientCode || '') || '—'}</td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={v.approved}
                        aria-label={v.approved ? 'অনুমোদন বাতিল করুন' : 'অনুমোদনের জন্য টিক দিন'}
                        onClick={() => onToggleApprove(v.id)}
                        title={v.approved ? 'অনুমোদিত (বাতিল করতে ট্যাপ করুন)' : 'অনুমোদন দিতে টিক দিন'}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                      >
                        <span
                          className={`w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center transition-colors ${
                            v.approved
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-white border-slate-400 text-transparent hover:border-emerald-700'
                          }`}
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </span>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            v.approved ? 'text-emerald-800' : 'text-slate-500'
                          }`}
                        >
                          {v.approved ? 'অনুমোদিত' : 'অনুমোদন'}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex flex-nowrap items-center justify-end gap-1.5 whitespace-nowrap">

                        <button
                          type="button"
                          onClick={() => setPreviewRecord(v)}
                          title="প্রিভিউ (A4)"
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>প্রিভিউ</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            downloadClientWordDoc(
                              v,
                              branch.fieldSettings,
                              branch.branchInfo.orgLogo
                            )
                          }
                          title="MS Word ডাউনলোড (A4)"
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-xs font-medium text-blue-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>Word</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === v.id}
                          onClick={() => handleDownloadPdf(v)}
                          title="PDF ডাউনলোড (A4)"
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 text-xs font-medium text-emerald-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-60"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDirectPrint(v)}
                          title="সরাসরি প্রিন্ট (A4)"
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>প্রিন্ট</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === v.id}
                          onClick={() => handleSharePdf(v)}
                          title="PDF শেয়ার"
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-60"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>শেয়ার</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onEdit(v)}
                          title="তথ্য সংশোধন"
                          className="min-h-[34px] p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {confirmDeleteId === v.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await onDelete(v.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-rose-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            নিশ্চিত মুছুন
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(v.id)}
                            title="মুছে ফেলুন"
                            className="min-h-[34px] p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Modal (A4 Sheet) */}
      {previewRecord && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6">
          <div className="bg-slate-100 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-300 shadow-2xl">
            <div className="bg-white px-4 sm:px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  A4 প্রিভিউ — {previewRecord.clientName || previewRecord.clientCode || 'গ্রাহক'}
                </h3>
                <p className="text-xs text-slate-500">ঋণ যাচাই প্রতিবেদন (A4 ফরমেট)</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadClientWordDoc(
                      previewRecord,
                      branch.fieldSettings,
                      branch.branchInfo.orgLogo
                    )
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Word</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (modalSheetRef.current) {
                      const safeClient = (previewRecord.clientName || previewRecord.clientCode || 'client').replace(/[\\/:*?"<>|]/g, '_');
                      await downloadPdfFromElement(modalSheetRef.current, `ঋণ_যাচাই_${safeClient}.pdf`, 'portrait');
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDirectPrint(previewRecord)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>প্রিন্ট</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (modalSheetRef.current) {
                      const safeClient = (previewRecord.clientName || previewRecord.clientCode || 'client').replace(/[\\/:*?"<>|]/g, '_');
                      await sharePdfFromElement(modalSheetRef.current, `ঋণ_যাচাই_${safeClient}.pdf`, `ঋণ যাচাই তথ্য`);
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>শেয়ার</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewRecord(null)}
                  className="min-h-[38px] p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-3 sm:p-6">
              <div className="mx-auto w-fit shadow-md border border-slate-300 bg-white">
                <A4ClientSheet
                  visit={previewRecord}
                  fieldSettings={branch.fieldSettings}
                  orgLogo={branch.branchInfo.orgLogo}
                  sheetRef={modalSheetRef}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Offscreen / Print-Only A4 Client Sheet */}
      {actionRecord && (
        <div className="fixed -left-[9999px] top-0 print-only-root" aria-hidden="true">
          <A4ClientSheet
            visit={actionRecord}
            fieldSettings={branch.fieldSettings}
            orgLogo={branch.branchInfo.orgLogo}
            sheetRef={offscreenRef}
          />
        </div>
      )}
    </div>
  );
};
