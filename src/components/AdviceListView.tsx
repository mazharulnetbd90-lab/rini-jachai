import React, {useMemo, useState} from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import type {BranchData, LoanVisitRecord} from '../types';
import {formatDateDisplay, toBnDigits} from '../lib/dateUtils';

interface AdviceListViewProps {
  branch: BranchData;
  onSaveAdvice: (visitId: string, adviceText: string) => Promise<void>;
}

function getAdviceDisplay(visit: LoanVisitRecord): string {
  if ((visit.advice || '').trim()) {
    return visit.advice!.trim();
  }
  const recLabel =
    visit.recommendationStatus === 'recommended'
      ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো'
      : visit.recommendationStatus === 'further_verification'
        ? 'অধিকতর যাচাই প্রয়োজন'
        : visit.recommendationStatus === 'not_recommended'
          ? 'ঋণ প্রদানের জন্য সুপারিশ করা হলো না'
          : '';
  const extra = (visit.recommendationRemarks || '').trim() || (visit.visitRemarks || '').trim();
  return [recLabel, extra].filter(Boolean).join(' — ');
}

function formatNameAndCode(name?: string, code?: string): string {
  const n = toBnDigits((name || '').trim());
  const c = toBnDigits((code || '').trim());
  if (n && c) return `${n} (${c})`;
  return n || c || '—';
}

function buildSingleAdviceMessage(visit: LoanVisitRecord): string {
  const officer = toBnDigits((visit.officerNamePin || '').trim()) || '—';
  const samity = formatNameAndCode(visit.samityName, visit.samityCode);
  const client = formatNameAndCode(visit.clientName, visit.clientCode);
  const guardian = toBnDigits((visit.husbandOrFatherName || '').trim()) || '—';
  const demand = visit.loanDemand?.trim()
    ? `${toBnDigits(visit.loanDemand.trim())} টাকা`
    : '—';
  const advice = getAdviceDisplay(visit) || '—';

  const relationLabel =
    visit.husbandOrFatherType === 'পিতা'
      ? 'পিতার নাম'
      : visit.husbandOrFatherType === 'স্বামী'
        ? 'স্বামীর নাম'
        : 'স্বামী/পিতার নাম';

  return [
    `কর্মীর নাম : ${officer}`,
    `সমিতির নাম ও কোড : ${samity}`,
    `গ্রাহকের নাম ও কোড : ${client}`,
    `${relationLabel} : ${guardian}`,
    `ঋণের চাহিদা : ${demand}`,
    `পরামর্শ : ${advice}`,
  ].join('\n');
}

export const AdviceListView: React.FC<AdviceListViewProps> = ({
  branch,
  onSaveAdvice,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftAdvice, setDraftAdvice] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState('');

  const activeVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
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
          v.husbandOrFatherName.toLowerCase().includes(q) ||
          getAdviceDisplay(v).toLowerCase().includes(q)
        );
      });
  }, [branch.visits, searchQuery]);

  const targetVisits = useMemo(() => {
    if (selectedIds.length === 0) return activeVisits;
    const set = new Set(selectedIds);
    return activeVisits.filter((v) => set.has(v.id));
  }, [activeVisits, selectedIds]);

  const bulkWhatsAppText = useMemo(() => {
    if (targetVisits.length === 0) return '';
    const header = `*পরামর্শ তালিকা* — ${branch.branchInfo.branchName || branch.branchInfo.orgName}`;
    const body = targetVisits
      .map((v, idx) => `${toBnDigits(idx + 1)}.\n${buildSingleAdviceMessage(v)}`)
      .join('\n\n');
    return `${header}\n\n${body}`;
  }, [targetVisits, branch.branchInfo.branchName, branch.branchInfo.orgName]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === activeVisits.length && activeVisits.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(activeVisits.map((v) => v.id));
    }
  };

  const handleStartEdit = (visit: LoanVisitRecord) => {
    setEditingId(visit.id);
    setDraftAdvice(getAdviceDisplay(visit));
  };

  const handleSave = async (visitId: string) => {
    setSavingId(visitId);
    try {
      await onSaveAdvice(visitId, draftAdvice.trim());
      setEditingId(null);
      setCopiedNotice('পরামর্শ সফলভাবে সংরক্ষণ করা হয়েছে।');
      setTimeout(() => setCopiedNotice(''), 3000);
    } finally {
      setSavingId(null);
    }
  };

  const handleCopyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(msg);
      setTimeout(() => setCopiedNotice(''), 3000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">পরামর্শ</h2>
        </div>

        {activeVisits.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopyText(bulkWhatsAppText, 'তালিকা ক্লিপবোর্ডে কপি করা হয়েছে।')
              }
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 whitespace-nowrap"
            >
              <Copy className="w-4 h-4" />
              <span>তালিকা কপি করুন</span>
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(bulkWhatsAppText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                WhatsApp এ শেয়ার করুন (
                {toBnDigits(targetVisits.length)} টি)
              </span>
            </a>
          </div>
        )}
      </div>

      {copiedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{copiedNotice}</span>
        </div>
      )}

      {/* Search & Select All */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

        {activeVisits.length > 0 && (
          <button
            type="button"
            onClick={toggleSelectAll}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start sm:self-auto whitespace-nowrap"
          >
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center ${
                selectedIds.length === activeVisits.length && activeVisits.length > 0
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'border-slate-400 bg-white'
              }`}
            >
              {selectedIds.length === activeVisits.length && activeVisits.length > 0 && (
                <Check className="w-3 h-3" />
              )}
            </span>
            <span>
              {selectedIds.length === activeVisits.length && activeVisits.length > 0
                ? 'নির্বাচন বাতিল করুন'
                : 'সবগুলো নির্বাচন করুন'}
            </span>
          </button>
        )}
      </div>

      {activeVisits.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-600">
          কোনো ভিজিটকৃত সদস্যের তথ্য পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeVisits.map((visit) => {
            const isSelected = selectedIds.includes(visit.id);
            const isEditing = editingId === visit.id;
            const adviceText = getAdviceDisplay(visit);
            const singleMsg = buildSingleAdviceMessage(visit);

            return (
              <div
                key={visit.id}
                className={`bg-white border rounded-2xl p-5 space-y-3 transition-colors ${
                  isSelected ? 'border-emerald-600 ring-1 ring-emerald-600/20' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => toggleSelect(visit.id)}
                    className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center ${
                        isSelected
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-slate-400 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatDateDisplay(visit.date) || '—'}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(visit)}
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>পরামর্শ লিখুন</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(singleMsg, 'সদস্যের তথ্য ক্লিপবোর্ডে কপি করা হয়েছে।')
                      }
                      title="কপি করুন"
                      className="min-h-[34px] p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(singleMsg)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-semibold text-slate-700 shrink-0">কর্মীর নাম :</span>
                    <span className="text-slate-900">
                      {toBnDigits(visit.officerNamePin) || '—'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-semibold text-slate-700 shrink-0">
                      সমিতির নাম ও কোড :
                    </span>
                    <span className="text-slate-900">
                      {formatNameAndCode(visit.samityName, visit.samityCode)}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-semibold text-slate-700 shrink-0">
                      গ্রাহকের নাম ও কোড :
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatNameAndCode(visit.clientName, visit.clientCode)}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-semibold text-slate-700 shrink-0">
                      স্বামী/পিতার নাম :
                    </span>
                    <span className="text-slate-900">
                      {toBnDigits(visit.husbandOrFatherName) || '—'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-semibold text-slate-700 shrink-0">ঋণের চাহিদা :</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-800">
                      {visit.loanDemand?.trim()
                        ? `${toBnDigits(visit.loanDemand.trim())} টাকা`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5 pt-1 border-t border-slate-100">
                    <span className="font-semibold text-slate-700 shrink-0">পরামর্শ :</span>
                    <span className="text-slate-900">{adviceText || '—'}</span>
                  </div>
                </div>

                {isEditing && (
                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'ঋণ প্রদানের জন্য সুপারিশ করা হলো',
                        'অধিকতর যাচাই প্রয়োজন',
                        'ঋণ প্রদানের জন্য সুপারিশ করা হলো না',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDraftAdvice(preset)}
                          className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 text-slate-700"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={draftAdvice}
                      onChange={(e) => setDraftAdvice(e.target.value)}
                      placeholder="পরামর্শ লিখুন..."
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>বাতিল</span>
                      </button>
                      <button
                        type="button"
                        disabled={savingId === visit.id}
                        onClick={() => handleSave(visit.id)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{savingId === visit.id ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
