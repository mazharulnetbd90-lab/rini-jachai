import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  createEmptyLoanVisit,
  createEmptyOtherOrgLoan,
  getOtherOrgLoans,
  type BranchInfo,
  type FieldSettings,
  type LoanVisitRecord,
  type OtherOrgLoanEntry,
  type YesNoValue,
} from '../types';
import {
  formatSlashDateInput,
  getNextVisitSerialNo,
  normalizeToSlashDate,
  sortSamitiesByCode,
  toBnDigits,
} from '../lib/dateUtils';
import {formatImageDataUrl, processProjectPhotoFile} from '../lib/imageUtils';
import {BankSelect} from './BankSelect';
import {OutlinedInput, OutlinedSelect, OutlinedTextarea} from './OutlinedField';

interface LoanVisitFormProps {
  branchInfo: BranchInfo;
  fieldSettings: FieldSettings;
  existingVisits?: LoanVisitRecord[];
  editingRecord?: LoanVisitRecord | null;
  onSave: (record: LoanVisitRecord) => Promise<void>;
  onCancelEdit?: () => void;
}

const YesNoToggle: React.FC<{
  label: string;
  value: YesNoValue;
  onChange: (val: YesNoValue) => void;
}> = ({label, value, onChange}) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
    <div className="inline-flex rounded-xl border border-slate-300 bg-slate-50 p-1 gap-1">
      {(['হ্যাঁ', 'না'] as const).map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(active ? '' : opt)}
            className={`min-h-[38px] px-5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  </div>
);

export const LoanVisitForm: React.FC<LoanVisitFormProps> = ({
  branchInfo,
  fieldSettings,
  existingVisits = [],
  editingRecord,
  onSave,
  onCancelEdit,
}) => {
  const initForm = (rec?: LoanVisitRecord | null): LoanVisitRecord => {
    if (!rec) return createEmptyLoanVisit(branchInfo);
    return {
      ...rec,
      otherOrgLoans: getOtherOrgLoans(rec),
    };
  };

  const [form, setForm] = useState<LoanVisitRecord>(() => initForm(editingRecord));
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(initForm(editingRecord));
    setCurrentStepIndex(0);
  }, [editingRecord, branchInfo]);

  const effectiveSerialNo = useMemo(() => {
    const existingSerial = (editingRecord?.serialNo || form.serialNo || '').trim();
    if (existingSerial) return existingSerial;
    return getNextVisitSerialNo(
      branchInfo.branchCode,
      form.date,
      existingVisits,
      form.id
    );
  }, [editingRecord?.serialNo, form.serialNo, form.date, form.id, branchInfo.branchCode, existingVisits]);

  const isEnabled = (key: string) => !fieldSettings.disabledStandardFields.includes(key);
  const enabledCustomFields = fieldSettings.customFields.filter((f) => f.enabled);

  const steps = useMemo(() => {
    const list: Array<{id: string; label: string}> = [];
    if (
      isEnabled('orgName') ||
      isEnabled('branchName') ||
      isEnabled('date') ||
      isEnabled('officerNamePin')
    ) {
      list.push({id: 'basic', label: 'প্রাথমিক ও কর্মীর তথ্য'});
    }
    if (isEnabled('samityName') || isEnabled('samityCode')) {
      list.push({id: 'samity', label: 'সমিতির তথ্য'});
    }
    if (
      isEnabled('clientName') ||
      isEnabled('clientCode') ||
      isEnabled('clientMobile') ||
      isEnabled('clientProfession') ||
      isEnabled('husbandOrFatherName') ||
      isEnabled('husbandProfession') ||
      isEnabled('guardian') ||
      isEnabled('husbandMobile') ||
      isEnabled('isLocal') ||
      isEnabled('hasElectricityBill') ||
      isEnabled('familyMembersCount') ||
      isEnabled('children') ||
      isEnabled('marriedChildren') ||
      isEnabled('studyingChildren')
    ) {
      list.push({id: 'client', label: 'গ্রাহক পরিচিতি ও পারিবারিক তথ্য'});
    }
    if (
      isEnabled('loanDemand') ||
      isEnabled('projectName') ||
      isEnabled('loanUsageSector') ||
      isEnabled('projectAge') ||
      isEnabled('loanRepaymentSource') ||
      isEnabled('professionSection') ||
      isEnabled('alternativeIncome')
    ) {
      list.push({id: 'loanIncome', label: 'ঋণ ও আয় ব্যয় তথ্য'});
    }
    if (isEnabled('otherOrgLoan')) {
      list.push({id: 'otherOrg', label: 'অন্য প্রতিষ্ঠানে ঋণের তথ্য'});
    }
    if (isEnabled('clientBankAccount') || isEnabled('husbandBankAccount')) {
      list.push({id: 'bank', label: 'ব্যাংক সংক্রান্ত তথ্য'});
    }
    if (isEnabled('guarantor1') || isEnabled('guarantor2')) {
      list.push({id: 'guarantor', label: 'জামিনদারের তথ্য'});
    }
    if (isEnabled('relativeLoan')) {
      list.push({id: 'relative', label: 'আত্মীয়ের ঋণ সংক্রান্ত তথ্য'});
    }
    if (
      isEnabled('visitRemarks') ||
      isEnabled('recommendation') ||
      enabledCustomFields.length > 0
    ) {
      list.push({id: 'remarks', label: 'ভিজিট ও যাচাই সংক্রান্ত মন্তব্য'});
    }
    if (isEnabled('projectPhoto')) {
      list.push({id: 'projectPhoto', label: 'প্রকল্পের ছবি'});
    }
    return list.length > 0 ? list : [{id: 'basic', label: 'প্রাথমিক ও কর্মীর তথ্য'}];
  }, [fieldSettings, enabledCustomFields.length]);

  const safeStepIndex = Math.min(currentStepIndex, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIndex];
  const isFirstStep = safeStepIndex === 0;
  const isLastStep = safeStepIndex === steps.length - 1;

  const goToStep = (index: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, index));
    setCurrentStepIndex(clamped);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const updateField = <K extends keyof LoanVisitRecord>(key: K, val: LoanVisitRecord[K]) => {
    setForm((prev) => ({...prev, [key]: val}));
  };

  const updateCustomField = (fieldId: string, val: string) => {
    setForm((prev) => ({
      ...prev,
      customValues: {...(prev.customValues || {}), [fieldId]: val},
    }));
  };

  const handleProjectPhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const formatted = await processProjectPhotoFile(file);
      updateField('projectPhoto', formatted);
    } catch {
      setPhotoError('ছবিটি প্রক্রিয়াকরণ করা যায়নি। অনুগ্রহ করে অন্য একটি ছবি নির্বাচন করুন।');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRotateProjectPhoto = async () => {
    if (!form.projectPhoto) return;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const rotated = await formatImageDataUrl(form.projectPhoto, 90);
      updateField('projectPhoto', rotated);
    } catch {
      setPhotoError('ছবিটি ঘোরানো যায়নি।');
    } finally {
      setPhotoBusy(false);
    }
  };

  const otherOrgList = useMemo(() => {
    if (form.otherOrgHasLoan !== 'হ্যাঁ') return [];
    const existing = getOtherOrgLoans(form);
    return existing.length > 0 ? existing : [createEmptyOtherOrgLoan()];
  }, [form]);

  const updateOtherOrgEntry = (id: string, patch: Partial<OtherOrgLoanEntry>) => {
    setForm((prev) => {
      const current = getOtherOrgLoans(prev);
      const base = current.length > 0 ? current : [createEmptyOtherOrgLoan()];
      const next = base.map((item) => (item.id === id ? {...item, ...patch} : item));
      return {
        ...prev,
        otherOrgLoans: next,
      };
    });
  };

  const addOtherOrgEntry = () => {
    setForm((prev) => {
      const current = getOtherOrgLoans(prev);
      const base = current.length > 0 ? current : [createEmptyOtherOrgLoan()];
      return {
        ...prev,
        otherOrgLoans: [...base, createEmptyOtherOrgLoan()],
      };
    });
  };

  const removeOtherOrgEntry = (id: string) => {
    setForm((prev) => {
      const current = getOtherOrgLoans(prev);
      const filtered = current.filter((item) => item.id !== id);
      return {
        ...prev,
        otherOrgLoans: filtered.length > 0 ? filtered : [createEmptyOtherOrgLoan()],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLastStep) {
      goToStep(safeStepIndex + 1);
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const cleanedOtherOrgs =
        form.otherOrgHasLoan === 'হ্যাঁ'
          ? getOtherOrgLoans(form).filter(
              (o) =>
                o.orgName.trim() ||
                o.loanAmount.trim() ||
                o.loanDate.trim() ||
                o.installmentType ||
                o.loanBalance.trim() ||
                o.loanStatus
            )
          : [];
      const firstOrg = cleanedOtherOrgs[0];
      const toSave: LoanVisitRecord = {
        ...form,
        serialNo: effectiveSerialNo,
        otherOrgLoans: cleanedOtherOrgs,
        otherOrgName: firstOrg?.orgName || '',
        otherOrgLoanAmount: firstOrg?.loanAmount || '',
        otherOrgLoanDate: firstOrg?.loanDate || '',
        otherOrgInstallmentType: firstOrg?.installmentType || '',
        otherOrgLoanBalance: firstOrg?.loanBalance || '',
        otherOrgLoanStatus: firstOrg?.loanStatus || '',
        updatedAt: now,
        createdAt: editingRecord ? form.createdAt : now,
      };
      await onSave(toSave);
      setForm(createEmptyLoanVisit(branchInfo));
      setCurrentStepIndex(0);
      window.scrollTo({top: 0, behavior: 'smooth'});
      setSavedNotice(
        editingRecord
          ? 'গ্রাহকের তথ্য সফলভাবে হালনাগাদ হয়েছে এবং ফর্ম নতুন এন্ট্রির জন্য প্রস্তুত।'
          : 'তথ্য সিস্টেমে সংরক্ষণ করা হয়েছে এবং নতুন তথ্যের জন্য ফরমেট খালি করা হয়েছে।'
      );
      setTimeout(() => setSavedNotice(''), 4500);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setForm(createEmptyLoanVisit(branchInfo));
    setCurrentStepIndex(0);
    if (onCancelEdit) onCancelEdit();
  };

  const bdProfLower = form.bdProfession.trim().toLowerCase();
  const isBusiness = bdProfLower.includes('ব্যবসা') || bdProfLower.includes('business');
  const isJob = bdProfLower.includes('চাকরি') || bdProfLower.includes('চাকুরী') || bdProfLower.includes('job');

  const progressPct = Math.round(((safeStepIndex + 1) / steps.length) * 100);

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          {editingRecord && (
            <h2 className="text-xl font-bold text-slate-900">
              ঋণ যাচাই তথ্য সংশোধন
            </h2>
          )}
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
            <span className="text-xs font-semibold text-emerald-800">ক্রমিক নং:</span>
            <span className="text-sm sm:text-base font-bold font-mono tabular-nums tracking-wide">
              {toBnDigits(effectiveSerialNo)}
            </span>
          </div>
        </div>
        {editingRecord && onCancelEdit && (
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap self-start"
          >
            সংশোধন বাতিল করুন
          </button>
        )}
      </div>

      {/* Modern Step Progress & Navigation Bar */}
      <div className="mb-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-emerald-800">
              ধাপ {toBnDigits(safeStepIndex + 1)} / {toBnDigits(steps.length)}
            </span>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {currentStep.label}
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-slate-600 shrink-0">
            {toBnDigits(progressPct)}%
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-emerald-700 transition-all duration-300"
            style={{width: `${progressPct}%`}}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {steps.map((st, idx) => {
            const isActive = idx === safeStepIndex;
            const isDone = idx < safeStepIndex;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => goToStep(idx)}
                className={`min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                    : isDone
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {toBnDigits(idx + 1)}. {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {savedNotice && (
        <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic & Officer (Emerald) */}
        {currentStep.id === 'basic' &&
          (isEnabled('orgName') || isEnabled('branchName') || isEnabled('date') || isEnabled('officerNamePin')) && (
          <section className="bg-white border border-emerald-200 border-l-4 border-l-emerald-600 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-semibold text-emerald-900 pb-2 border-b border-emerald-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 shrink-0" />
              <span>প্রাথমিক ও কর্মীর তথ্য</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {isEnabled('orgName') && (
                <OutlinedInput
                  label="সংস্থার নাম"
                  value={form.orgName}
                  onChange={(e) => updateField('orgName', e.target.value)}
                />
              )}
              {isEnabled('branchName') && (
                <OutlinedInput
                  label="শাখার নাম"
                  value={form.branchName}
                  onChange={(e) => updateField('branchName', e.target.value)}
                />
              )}
              {isEnabled('date') && (
                <OutlinedInput
                  label="তারিখ"
                  type="date"
                  mono
                  alwaysFloat
                  value={form.date}
                  onChange={(e) => updateField('date', e.target.value)}
                />
              )}
              {(fieldSettings.officers?.length || 0) > 0 && isEnabled('officerNamePin') && (
                <OutlinedSelect
                  label="কর্মী নির্বাচন করুন"
                  value={
                    fieldSettings.officers?.find((o) => {
                      const formatted = o.pin ? `${o.name} (${o.pin})` : o.name;
                      return formatted === form.officerNamePin;
                    })?.id || ''
                  }
                  onChange={(e) => {
                    const chosen = fieldSettings.officers?.find((o) => o.id === e.target.value);
                    if (chosen) {
                      const val = chosen.pin
                        ? chosen.name
                          ? `${chosen.name} (${chosen.pin})`
                          : chosen.pin
                        : chosen.name;
                      updateField('officerNamePin', val);
                    }
                  }}
                >
                  <option value="">-- কর্মী নির্বাচন করুন অথবা নিচে লিখুন --</option>
                  {fieldSettings.officers?.map((off) => (
                    <option key={off.id} value={off.id}>
                      {off.name} {off.pin ? `(${off.pin})` : ''}
                    </option>
                  ))}
                </OutlinedSelect>
              )}
              {isEnabled('officerNamePin') && (
                <div className={(fieldSettings.officers?.length || 0) > 0 ? 'sm:col-span-2' : ''}>
                  <OutlinedInput
                    label="কর্মীর নাম ও পিন"
                    value={form.officerNamePin}
                    onChange={(e) => updateField('officerNamePin', e.target.value)}
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 2: Samity Info (Sky) */}
        {currentStep.id === 'samity' && (isEnabled('samityName') || isEnabled('samityCode')) && (
          <section className="bg-white border border-sky-200 border-l-4 border-l-sky-600 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-semibold text-sky-900 pb-2 border-b border-sky-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 shrink-0" />
              <span>সমিতির তথ্য</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(fieldSettings.samities?.length || 0) > 0 && (
                <div className="sm:col-span-2">
                  <OutlinedSelect
                    label="সমিতি নির্বাচন করুন"
                    value={
                      fieldSettings.samities?.find(
                        (s) => s.name === form.samityName && s.code === form.samityCode
                      )?.id || ''
                    }
                    onChange={(e) => {
                      const chosen = fieldSettings.samities?.find(
                        (s) => s.id === e.target.value
                      );
                      if (chosen) {
                        setForm((prev) => ({
                          ...prev,
                          samityName: chosen.name,
                          samityCode: chosen.code,
                        }));
                      }
                    }}
                  >
                    <option value="">-- সমিতি নির্বাচন করুন অথবা নিচে লিখুন --</option>
                    {sortSamitiesByCode(fieldSettings.samities || []).map((sm) => (
                      <option key={sm.id} value={sm.id}>
                        {sm.name} {sm.code ? `(${sm.code})` : ''}
                      </option>
                    ))}
                  </OutlinedSelect>
                </div>
              )}
              {isEnabled('samityName') && (
                <OutlinedInput
                  label="সমিতির নাম"
                  value={form.samityName}
                  onChange={(e) => {
                    const val = e.target.value;
                    const match = fieldSettings.samities?.find(
                      (s) => s.name.trim().toLowerCase() === val.trim().toLowerCase()
                    );
                    setForm((prev) => ({
                      ...prev,
                      samityName: val,
                      samityCode: match ? match.code : prev.samityCode,
                    }));
                  }}
                />
              )}
              {isEnabled('samityCode') && (
                <OutlinedInput
                  label="সমিতি কোড"
                  mono
                  value={form.samityCode}
                  onChange={(e) => {
                    const val = e.target.value;
                    const match = fieldSettings.samities?.find(
                      (s) => s.code.trim().toLowerCase() === val.trim().toLowerCase()
                    );
                    setForm((prev) => ({
                      ...prev,
                      samityCode: val,
                      samityName: match ? match.name : prev.samityName,
                    }));
                  }}
                />
              )}
            </div>
          </section>
        )}

        {/* Section 3: Client Identity & Family Info (Amber) */}
        {currentStep.id === 'client' &&
          (isEnabled('clientName') ||
          isEnabled('clientCode') ||
          isEnabled('clientMobile') ||
          isEnabled('clientProfession') ||
          isEnabled('husbandOrFatherName') ||
          isEnabled('husbandProfession') ||
          isEnabled('guardian') ||
          isEnabled('husbandMobile') ||
          isEnabled('isLocal') ||
          isEnabled('hasElectricityBill') ||
          isEnabled('familyMembersCount') ||
          isEnabled('children') ||
          isEnabled('marriedChildren') ||
          isEnabled('studyingChildren')) && (
          <section className="bg-white border border-amber-200 border-l-4 border-l-amber-600 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
            <h3 className="text-base font-semibold text-amber-900 pb-2 border-b border-amber-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 shrink-0" />
              <span>গ্রাহক পরিচিতি ও পারিবারিক তথ্য</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* ১ম সারি: গ্রাহকের নাম, কোড */}
              {isEnabled('clientName') && (
                <OutlinedInput
                  label="গ্রাহকের নাম"
                  value={form.clientName}
                  onChange={(e) => updateField('clientName', e.target.value)}
                />
              )}
              {isEnabled('clientCode') && (
                <OutlinedInput
                  label="কোড"
                  mono
                  value={form.clientCode}
                  onChange={(e) => updateField('clientCode', e.target.value)}
                />
              )}

              {/* ২য় সারি: মোবাইল নাম্বার, পেশা */}
              {isEnabled('clientMobile') && (
                <OutlinedInput
                  label="মোবাইল নাম্বার"
                  type="tel"
                  mono
                  hint="০১৭০০-০০০০০০"
                  value={form.clientMobile || ''}
                  onChange={(e) => updateField('clientMobile', e.target.value)}
                />
              )}
              {isEnabled('clientProfession') && (
                <div className="space-y-1.5">
                  <OutlinedInput
                    label="পেশা"
                    value={form.clientProfession || ''}
                    onChange={(e) => updateField('clientProfession', e.target.value)}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {['গৃহিণী', 'ব্যবসায়', 'চাকরি', 'দর্জি', 'কৃষি'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateField('clientProfession', preset)}
                        className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                          form.clientProfession === preset
                            ? 'bg-violet-600 text-white border-violet-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ৩য় সারি: স্বামী/ পিতার নাম (সিলেক্ট) */}
              {(isEnabled('husbandOrFatherName') ||
                isEnabled('husbandProfession') ||
                isEnabled('husbandMobile')) && (
                <div className="sm:col-span-2 pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600">
                      সম্পর্ক নির্বাচন করুন (স্বামী / পিতা)
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 gap-1">
                      {(['স্বামী', 'পিতা'] as const).map((rel) => {
                        const active = (form.husbandOrFatherType || '') === rel;
                        return (
                          <button
                            key={rel}
                            type="button"
                            onClick={() =>
                              updateField('husbandOrFatherType', active ? '' : rel)
                            }
                            className={`px-4 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-amber-700 text-white shadow-sm'
                                : 'text-slate-700 hover:bg-white'
                            }`}
                          >
                            {rel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {isEnabled('husbandOrFatherName') && (
                    <OutlinedInput
                      label={
                        form.husbandOrFatherType === 'পিতা'
                          ? 'পিতার নাম'
                          : form.husbandOrFatherType === 'স্বামী'
                            ? 'স্বামীর নাম'
                            : 'স্বামী/ পিতার নাম'
                      }
                      value={form.husbandOrFatherName}
                      onChange={(e) => updateField('husbandOrFatherName', e.target.value)}
                    />
                  )}
                </div>
              )}

              {/* ৪র্থ সারি: পেশা, মোবাইল নাম্বার */}
              {isEnabled('husbandProfession') && (
                <div className="space-y-1.5">
                  <OutlinedInput
                    label="পেশা"
                    value={form.husbandProfession || ''}
                    onChange={(e) => updateField('husbandProfession', e.target.value)}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {['ব্যবসায়', 'চাকরি', 'কৃষি', 'প্রবাসী', 'শ্রমিক'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateField('husbandProfession', preset)}
                        className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                          form.husbandProfession === preset
                            ? 'bg-violet-600 text-white border-violet-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {isEnabled('husbandMobile') && (
                <div>
                  <OutlinedInput
                    label="মোবাইল নাম্বার"
                    type="tel"
                    mono
                    hint="০১৭০০-০০০০০০"
                    value={form.husbandMobile || ''}
                    onChange={(e) => updateField('husbandMobile', e.target.value)}
                  />
                </div>
              )}

              {/* অভিভাবক: স্বামী / অন্যান্য */}
              {isEnabled('guardian') && (
                <div className="sm:col-span-2 space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-sm font-medium text-slate-700">অভিভাবক</label>
                    <div className="inline-flex rounded-xl border border-slate-300 bg-slate-50 p-1 gap-1">
                      {(['স্বামী', 'অন্যান্য'] as const).map((opt) => {
                        const active = (form.guardianType || '') === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                guardianType: active ? '' : opt,
                                guardianName: !active && opt === 'স্বামী' ? '' : prev.guardianName,
                                guardianProfession:
                                  !active && opt === 'স্বামী' ? '' : prev.guardianProfession,
                                guardianMobile:
                                  !active && opt === 'স্বামী' ? '' : prev.guardianMobile,
                              }))
                            }
                            className={`min-h-[38px] px-5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-emerald-800 text-white shadow-sm'
                                : 'text-slate-700 hover:bg-white'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(form.guardianType === 'অন্যান্য' ||
                    (!form.guardianType &&
                      Boolean(
                        form.guardianName?.trim() ||
                          form.guardianProfession?.trim() ||
                          form.guardianMobile?.trim()
                      ))) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-white border border-amber-200">
                      <OutlinedInput
                        label="নাম"
                        value={form.guardianName || ''}
                        onChange={(e) => updateField('guardianName', e.target.value)}
                      />
                      <OutlinedInput
                        label="পেশা"
                        value={form.guardianProfession || ''}
                        onChange={(e) => updateField('guardianProfession', e.target.value)}
                      />
                      <div className="sm:col-span-2 sm:max-w-xs">
                        <OutlinedInput
                          label="মোবাইল নাম্বার"
                          type="tel"
                          mono
                          hint="০১৭০০-০০০০০০"
                          value={form.guardianMobile || ''}
                          onChange={(e) => updateField('guardianMobile', e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* স্থানীয় : হ্যাঁ/ না ও বিদ্যুৎ বিল: হ্যাঁ/ না (পূর্বের শর্তসহ) */}
            {(isEnabled('isLocal') || isEnabled('hasElectricityBill')) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                {isEnabled('isLocal') && (
                  <div className="space-y-3">
                    <YesNoToggle
                      label="স্থানীয়"
                      value={form.isLocal}
                      onChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          isLocal: val,
                          rentAmount: val === 'হ্যাঁ' ? '' : prev.rentAmount,
                        }))
                      }
                    />
                    {form.isLocal === 'না' && (
                      <OutlinedInput
                        label="ভাড়ার পরিমাণ (টাকা)"
                        inputMode="numeric"
                        mono
                        suffix="টাকা"
                        value={form.rentAmount}
                        onChange={(e) => updateField('rentAmount', e.target.value)}
                      />
                    )}
                  </div>
                )}

                {isEnabled('hasElectricityBill') && (
                  <div className="space-y-3">
                    <YesNoToggle
                      label="বিদ্যুৎ বিল"
                      value={form.hasElectricityBill}
                      onChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          hasElectricityBill: val,
                          electricityBillOwnerName: val === 'হ্যাঁ' ? '' : prev.electricityBillOwnerName,
                          electricityBillRelation: val === 'হ্যাঁ' ? '' : prev.electricityBillRelation,
                        }))
                      }
                    />
                    {form.hasElectricityBill === 'না' && (
                      <div className="grid grid-cols-1 gap-3 pt-1">
                        <OutlinedInput
                          label="কার নাম (বিদ্যুৎ বিল)"
                          value={form.electricityBillOwnerName}
                          onChange={(e) => updateField('electricityBillOwnerName', e.target.value)}
                        />
                        <OutlinedInput
                          label="তার সাথে সম্পর্ক"
                          hint="যেমন: বাড়িওয়ালা / পিতা / শ্বশুর"
                          value={form.electricityBillRelation}
                          onChange={(e) => updateField('electricityBillRelation', e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* পরিবারের মোট সদস্য সংখ্যা, সন্তান */}
            {(isEnabled('familyMembersCount') || isEnabled('children')) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                {isEnabled('familyMembersCount') && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-center">
                    <OutlinedInput
                      label="পরিবারের মোট সদস্য সংখ্যা"
                      inputMode="numeric"
                      mono
                      suffix="জন"
                      value={form.familyMembersCount || ''}
                      onChange={(e) => updateField('familyMembersCount', e.target.value)}
                    />
                  </div>
                )}

                {isEnabled('children') && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">সন্তান</div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <OutlinedInput
                        label="ছেলে (জন)"
                        inputMode="numeric"
                        mono
                        value={form.childrenSon}
                        onChange={(e) => updateField('childrenSon', e.target.value)}
                      />
                      <OutlinedInput
                        label="মেয়ে (জন)"
                        inputMode="numeric"
                        mono
                        value={form.childrenDaughter}
                        onChange={(e) => updateField('childrenDaughter', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* বিবাহিত, লেখাপড়া */}
            {(isEnabled('marriedChildren') || isEnabled('studyingChildren')) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {isEnabled('marriedChildren') && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">বিবাহিত</div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <OutlinedInput
                        label="ছেলে (জন)"
                        inputMode="numeric"
                        mono
                        value={form.marriedChildrenSon}
                        onChange={(e) => updateField('marriedChildrenSon', e.target.value)}
                      />
                      <OutlinedInput
                        label="মেয়ে (জন)"
                        inputMode="numeric"
                        mono
                        value={form.marriedChildrenDaughter}
                        onChange={(e) => updateField('marriedChildrenDaughter', e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {isEnabled('studyingChildren') && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">লেখাপড়া</div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <OutlinedInput
                        label="ছেলে (জন)"
                        inputMode="numeric"
                        mono
                        value={form.studyingChildrenSon}
                        onChange={(e) => updateField('studyingChildrenSon', e.target.value)}
                      />
                      <OutlinedInput
                        label="মেয়ে (জন)"
                        inputMode="numeric"
                        mono
                        value={form.studyingChildrenDaughter}
                        onChange={(e) => updateField('studyingChildrenDaughter', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Section 4: Loan & Income/Expense Info (Violet) */}
        {currentStep.id === 'loanIncome' &&
          (isEnabled('loanDemand') ||
          isEnabled('projectName') ||
          isEnabled('loanUsageSector') ||
          isEnabled('projectAge') ||
          isEnabled('loanRepaymentSource') ||
          isEnabled('professionSection') ||
          isEnabled('alternativeIncome')) && (
          <section className="bg-white border border-violet-200 border-l-4 border-l-violet-600 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
            <h3 className="text-base font-semibold text-violet-900 pb-2 border-b border-violet-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-violet-600 shrink-0" />
              <span>ঋণ ও আয় ব্যয় তথ্য</span>
            </h3>

            {(isEnabled('loanDemand') ||
              isEnabled('projectName') ||
              isEnabled('loanUsageSector') ||
              isEnabled('projectAge') ||
              isEnabled('loanRepaymentSource')) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {isEnabled('loanDemand') && (
                  <OutlinedInput
                    label="ঋণ চাহিদা (টাকা)"
                    inputMode="numeric"
                    mono
                    suffix="টাকা"
                    value={form.loanDemand}
                    onChange={(e) => updateField('loanDemand', e.target.value)}
                  />
                )}

                {isEnabled('projectName') && (
                  <OutlinedInput
                    label="প্রকল্প"
                    value={form.projectName}
                    onChange={(e) => updateField('projectName', e.target.value)}
                  />
                )}

                {isEnabled('loanUsageSector') && (
                  <OutlinedInput
                    label="ঋণ ব্যবহার এর খাত"
                    value={form.loanUsageSector || ''}
                    onChange={(e) => updateField('loanUsageSector', e.target.value)}
                  />
                )}

                {isEnabled('projectAge') && (
                  <OutlinedInput
                    label="প্রকল্প এর বয়স"
                    hint="যেমন: ২ বছর / ৬ মাস"
                    value={form.projectAge || ''}
                    onChange={(e) => updateField('projectAge', e.target.value)}
                  />
                )}

                {isEnabled('loanRepaymentSource') && (
                  <div className="sm:col-span-2 space-y-1.5">
                    <OutlinedInput
                      label="ঋণ পরিশোধ এর উৎস"
                      value={form.loanRepaymentSource || ''}
                      onChange={(e) => updateField('loanRepaymentSource', e.target.value)}
                    />
                    <div className="flex flex-wrap items-center gap-1">
                      {['ব্যবসায়', 'চাকরি', 'কৃষি', 'প্রবাসী আয়'].map((src) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => updateField('loanRepaymentSource', src)}
                          className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                            form.loanRepaymentSource === src
                              ? 'bg-violet-600 text-white border-violet-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {src}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {isEnabled('professionSection') && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    পেশা (বাংলাদেশ / প্রবাসী)
                  </label>
                  <div className="inline-flex rounded-xl border border-slate-300 bg-slate-50 p-1 gap-1">
                    {(['বাংলাদেশ', 'প্রবাসী'] as const).map((cat) => {
                      const active = form.professionCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => updateField('professionCategory', active ? '' : cat)}
                          className={`min-h-[40px] px-5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-emerald-800 text-white shadow-sm'
                              : 'text-slate-700 hover:bg-white'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {form.professionCategory === 'বাংলাদেশ' && (
                  <div className="space-y-4 pt-2 border-t border-slate-100">
                    <div className="space-y-1.5">
                      <OutlinedInput
                        label="পেশা"
                        hint="যেমন: ব্যবসায়, চাকরি, কৃষি..."
                        value={form.bdProfession}
                        onChange={(e) => updateField('bdProfession', e.target.value)}
                      />
                      <div className="flex items-center gap-1.5">
                        {['ব্যবসায়', 'চাকরি', 'কৃষি'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateField('bdProfession', preset)}
                            className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                              form.bdProfession === preset
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {isBusiness && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <YesNoToggle
                          label="ট্রেড লাইসেন্স"
                          value={form.hasTradeLicense}
                          onChange={(val) => updateField('hasTradeLicense', val)}
                        />
                        <YesNoToggle
                          label="চুক্তি পত্র"
                          value={form.hasAgreement}
                          onChange={(val) => updateField('hasAgreement', val)}
                        />
                      </div>
                    )}

                    {isJob && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <YesNoToggle
                          label="পে স্লিপ"
                          value={form.hasPaySlip}
                          onChange={(val) => updateField('hasPaySlip', val)}
                        />
                        <YesNoToggle
                          label="ব্যাংক বিবরনী"
                          value={form.hasBankStatement}
                          onChange={(val) => updateField('hasBankStatement', val)}
                        />
                      </div>
                    )}

                    <div className="max-w-md grid grid-cols-[120px_1fr] gap-2.5">
                      <OutlinedSelect
                        label="সময়কাল"
                        value={form.incomePeriod}
                        onChange={(e) =>
                          updateField('incomePeriod', e.target.value as 'দৈনিক' | 'মাসিক')
                        }
                      >
                        <option value="দৈনিক">দৈনিক</option>
                        <option value="মাসিক">মাসিক</option>
                      </OutlinedSelect>
                      <OutlinedInput
                        label="আয়ের পরিমাণ (টাকা)"
                        inputMode="numeric"
                        mono
                        suffix="টাকা"
                        value={form.incomeAmount}
                        onChange={(e) => updateField('incomeAmount', e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {form.professionCategory === 'প্রবাসী' && (
                  <div className="space-y-4 pt-2 border-t border-slate-100">
                    <OutlinedInput
                      label="দেশের নাম"
                      hint="যেমন: সৌদি আরব, সংযুক্ত আরব আমিরাত, মালয়েশিয়া..."
                      value={form.expatCountryName || ''}
                      onChange={(e) => updateField('expatCountryName', e.target.value)}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <YesNoToggle
                        label="আকামা"
                        value={form.hasAqama}
                        onChange={(val) => updateField('hasAqama', val)}
                      />
                      <YesNoToggle
                        label="পাসপোর্ট"
                        value={form.hasPassport}
                        onChange={(val) => updateField('hasPassport', val)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <YesNoToggle
                        label="বিকাশ বিবরনী"
                        value={form.hasBkashStatement}
                        onChange={(val) => updateField('hasBkashStatement', val)}
                      />
                      <OutlinedInput
                        label="আয় (মাসিক) (টাকা)"
                        inputMode="numeric"
                        mono
                        suffix="টাকা"
                        value={form.expatMonthlyIncome}
                        onChange={(e) => updateField('expatMonthlyIncome', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {isEnabled('alternativeIncome') && (
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <YesNoToggle
                  label="বিকল্প আয়"
                  value={
                    form.hasAlternativeIncome ||
                    (form.alternativeIncome?.trim() || form.alternativeIncomeSource?.trim()
                      ? 'হ্যাঁ'
                      : '')
                  }
                  onChange={(val) =>
                    setForm((prev) => ({
                      ...prev,
                      hasAlternativeIncome: val,
                      alternativeIncomeSource: val === 'না' ? '' : prev.alternativeIncomeSource,
                      alternativeIncome: val === 'না' ? '' : prev.alternativeIncome,
                    }))
                  }
                />

                {(form.hasAlternativeIncome === 'হ্যাঁ' ||
                  (form.hasAlternativeIncome !== 'না' &&
                    Boolean(form.alternativeIncome?.trim() || form.alternativeIncomeSource?.trim()))) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-white border border-teal-200">
                    <div className="space-y-1.5">
                      <OutlinedInput
                        label="বিকল্প আয়ের উৎস"
                        value={form.alternativeIncomeSource || ''}
                        onChange={(e) => updateField('alternativeIncomeSource', e.target.value)}
                      />
                      <div className="flex flex-wrap items-center gap-1">
                        {['কৃষি', 'গবাদিপশু', 'ভাড়া', 'চাকরি', 'ব্যবসায়'].map((src) => (
                          <button
                            key={src}
                            type="button"
                            onClick={() => updateField('alternativeIncomeSource', src)}
                            className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                              form.alternativeIncomeSource === src
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {src}
                          </button>
                        ))}
                      </div>
                    </div>
                    <OutlinedInput
                      label="বিকল্প আয়ের পরিমাণ (টাকা)"
                      inputMode="numeric"
                      mono
                      suffix="টাকা"
                      value={form.alternativeIncome || ''}
                      onChange={(e) => updateField('alternativeIncome', e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Section 5: Other Institution Loan (Teal - Multiple Organizations) */}
        {currentStep.id === 'otherOrg' && isEnabled('otherOrgLoan') && (
          <section className="bg-white border border-teal-200 border-l-4 border-l-teal-600 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-semibold text-teal-900 pb-2 border-b border-teal-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 shrink-0" />
              <span>অন্য প্রতিষ্ঠানে ঋণের তথ্য</span>
            </h3>

            <YesNoToggle
              label="অন্য প্রতিষ্ঠানে ঋণ আছে?"
              value={form.otherOrgHasLoan || ''}
              onChange={(val) =>
                setForm((prev) => ({
                  ...prev,
                  otherOrgHasLoan: val,
                  otherOrgLoans:
                    val === 'হ্যাঁ'
                      ? getOtherOrgLoans(prev).length > 0
                        ? getOtherOrgLoans(prev)
                        : [createEmptyOtherOrgLoan()]
                      : val === 'না'
                        ? []
                        : prev.otherOrgLoans,
                  otherOrgName: val === 'না' ? '' : prev.otherOrgName,
                  otherOrgLoanAmount: val === 'না' ? '' : prev.otherOrgLoanAmount,
                  otherOrgLoanDate: val === 'না' ? '' : prev.otherOrgLoanDate,
                  otherOrgInstallmentType: val === 'না' ? '' : prev.otherOrgInstallmentType,
                  otherOrgLoanBalance: val === 'না' ? '' : prev.otherOrgLoanBalance,
                  otherOrgLoanStatus: val === 'না' ? '' : prev.otherOrgLoanStatus,
                }))
              }
            />

            {form.otherOrgHasLoan === 'হ্যাঁ' && (
              <div className="space-y-4">
                {otherOrgList.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="space-y-4 p-4 rounded-xl bg-white border border-teal-200"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-teal-100">
                      <h4 className="text-sm font-semibold text-teal-900">
                        প্রতিষ্ঠান {toBnDigits(idx + 1)}
                      </h4>
                      {otherOrgList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeOtherOrgEntry(entry.id)}
                          className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>মুছুন</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <OutlinedInput
                          label="প্রতিষ্ঠানের নাম"
                          hint="যেমন: আশা / ব্র্যাক / গ্রামীণ ব্যাংক..."
                          value={entry.orgName}
                          onChange={(e) =>
                            updateOtherOrgEntry(entry.id, {orgName: e.target.value})
                          }
                        />
                      </div>
                      <OutlinedInput
                        label="ঋণের পরিমাণ (টাকা)"
                        inputMode="numeric"
                        mono
                        suffix="টাকা"
                        value={entry.loanAmount}
                        onChange={(e) =>
                          updateOtherOrgEntry(entry.id, {loanAmount: e.target.value})
                        }
                      />
                      <OutlinedInput
                        label="গ্রহনের তারিখ (দিন/মাস/বছর)"
                        inputMode="numeric"
                        maxLength={10}
                        mono
                        hint="২৫/০২/২০২৬"
                        value={normalizeToSlashDate(entry.loanDate)}
                        onChange={(e) => {
                          const formatted = formatSlashDateInput(
                            e.target.value,
                            normalizeToSlashDate(entry.loanDate)
                          );
                          updateOtherOrgEntry(entry.id, {loanDate: formatted});
                        }}
                      />
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          সাপ্তাহিক / মাসিক
                        </label>
                        <div className="inline-flex rounded-xl border border-slate-300 bg-slate-50 p-1 gap-1">
                          {(['সাপ্তাহিক', 'মাসিক'] as const).map((opt) => {
                            const active = entry.installmentType === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  updateOtherOrgEntry(entry.id, {
                                    installmentType: active ? '' : opt,
                                  })
                                }
                                className={`min-h-[38px] px-5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                                  active
                                    ? 'bg-teal-700 text-white shadow-sm'
                                    : 'text-slate-700 hover:bg-white'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <OutlinedInput
                        label="ঋণ স্থিতি (টাকা)"
                        inputMode="numeric"
                        mono
                        suffix="টাকা"
                        value={entry.loanBalance}
                        onChange={(e) =>
                          updateOtherOrgEntry(entry.id, {loanBalance: e.target.value})
                        }
                      />
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          নিয়মিত / অনিয়মিত
                        </label>
                        <div className="inline-flex rounded-xl border border-slate-300 bg-slate-50 p-1 gap-1">
                          {(['নিয়মিত', 'অনিয়মিত'] as const).map((opt) => {
                            const active = entry.loanStatus === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  updateOtherOrgEntry(entry.id, {
                                    loanStatus: active ? '' : opt,
                                  })
                                }
                                className={`min-h-[38px] px-5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                                  active
                                    ? 'bg-teal-700 text-white shadow-sm'
                                    : 'text-slate-700 hover:bg-white'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addOtherOrgEntry}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-teal-300 bg-white hover:bg-teal-50 text-teal-900 text-sm font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>আরও প্রতিষ্ঠানের তথ্য যুক্ত করুন</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* Section 6: Client & Husband Bank Accounts (Indigo) */}
        {currentStep.id === 'bank' &&
          (isEnabled('clientBankAccount') || isEnabled('husbandBankAccount')) && (
          <section className="bg-white border border-indigo-200 border-l-4 border-l-indigo-600 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-semibold text-indigo-900 pb-2 border-b border-indigo-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 shrink-0" />
              <span>ব্যাংক সংক্রান্ত তথ্য</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {isEnabled('clientBankAccount') && (
                <div>
                  <BankSelect
                    label="গ্রাহকের ব্যাংকের নাম"
                    value={form.clientBankAccount}
                    onChange={(val) =>
                      setForm((prev) => ({
                        ...prev,
                        clientBankAccount: val,
                        clientBankAccountNo: '',
                      }))
                    }
                  />
                </div>
              )}
              {isEnabled('husbandBankAccount') && (
                <div>
                  <BankSelect
                    label={
                      form.husbandOrFatherType === 'পিতা'
                        ? 'পিতার ব্যাংকের নাম'
                        : form.husbandOrFatherType === 'স্বামী'
                          ? 'স্বামীর ব্যাংকের নাম'
                          : 'স্বামী/পিতার ব্যাংকের নাম'
                    }
                    value={form.husbandBankAccount}
                    onChange={(val) =>
                      setForm((prev) => ({
                        ...prev,
                        husbandBankAccount: val,
                        husbandBankAccountNo: '',
                      }))
                    }
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 7: Guarantors (Cyan) */}
        {currentStep.id === 'guarantor' &&
          (isEnabled('guarantor1') || isEnabled('guarantor2')) && (
          <section className="bg-white border border-cyan-200 border-l-4 border-l-cyan-600 rounded-2xl p-5 sm:p-6 space-y-6 shadow-sm">
            <h3 className="text-base font-semibold text-cyan-900 pb-2 border-b border-cyan-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-600 shrink-0" />
              <span>জামিনদারের তথ্য</span>
            </h3>

            {isEnabled('guarantor1') && (
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-emerald-900">১ম জামিনদার</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <OutlinedInput
                    label="নাম"
                    value={form.guarantor1Name}
                    onChange={(e) => updateField('guarantor1Name', e.target.value)}
                  />
                  <OutlinedInput
                    label="সম্পর্ক"
                    value={form.guarantor1Relation}
                    onChange={(e) => updateField('guarantor1Relation', e.target.value)}
                  />
                  <OutlinedInput
                    label="মোবাইল নং"
                    type="tel"
                    mono
                    hint="০১৭০০-০০০০০০"
                    value={form.guarantor1Mobile}
                    onChange={(e) => updateField('guarantor1Mobile', e.target.value)}
                  />
                  <OutlinedInput
                    label="পেশা"
                    value={form.guarantor1Profession}
                    onChange={(e) => updateField('guarantor1Profession', e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <BankSelect
                      label="ব্যাংকের নাম"
                      value={form.guarantor1BankAccount}
                      onChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          guarantor1BankAccount: val,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {isEnabled('guarantor2') && (
              <div className="space-y-4 pt-5 border-t border-slate-100">
                <h4 className="text-sm font-semibold text-emerald-900">২য় জামিনদার</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <OutlinedInput
                    label="নাম"
                    value={form.guarantor2Name}
                    onChange={(e) => updateField('guarantor2Name', e.target.value)}
                  />
                  <OutlinedInput
                    label="সম্পর্ক"
                    value={form.guarantor2Relation}
                    onChange={(e) => updateField('guarantor2Relation', e.target.value)}
                  />
                  <OutlinedInput
                    label="মোবাইল নং"
                    type="tel"
                    mono
                    hint="০১৭০০-০০০০০০"
                    value={form.guarantor2Mobile}
                    onChange={(e) => updateField('guarantor2Mobile', e.target.value)}
                  />
                  <OutlinedInput
                    label="পেশা"
                    value={form.guarantor2Profession}
                    onChange={(e) => updateField('guarantor2Profession', e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <BankSelect
                      label="ব্যাংকের নাম"
                      value={form.guarantor2BankAccount}
                      onChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          guarantor2BankAccount: val,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 8: Relative Loan (Rose) */}
        {currentStep.id === 'relative' && isEnabled('relativeLoan') && (
          <section className="bg-white border border-rose-200 border-l-4 border-l-rose-600 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-semibold text-rose-900 pb-2 border-b border-rose-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 shrink-0" />
              <span>আত্মীয়ের ঋণ সংক্রান্ত তথ্য</span>
            </h3>
            <YesNoToggle
              label="সদস্য এর কোন আত্মীয় সংস্থা হতে ঋণ গ্রহণ করেছে"
              value={form.relativeHasLoan}
              onChange={(val) =>
                setForm((prev) => ({
                  ...prev,
                  relativeHasLoan: val,
                  relativeName: val === 'না' ? '' : prev.relativeName,
                  relativeLoanAmount: val === 'না' ? '' : prev.relativeLoanAmount,
                  relativeRelation: val === 'না' ? '' : prev.relativeRelation,
                }))
              }
            />

            {form.relativeHasLoan === 'হ্যাঁ' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <OutlinedInput
                  label="নাম"
                  value={form.relativeName}
                  onChange={(e) => updateField('relativeName', e.target.value)}
                />
                <OutlinedInput
                  label="পরিমাণ (টাকা)"
                  inputMode="numeric"
                  mono
                  suffix="টাকা"
                  value={form.relativeLoanAmount}
                  onChange={(e) => updateField('relativeLoanAmount', e.target.value)}
                />
                <OutlinedInput
                  label="সম্পর্ক"
                  value={form.relativeRelation}
                  onChange={(e) => updateField('relativeRelation', e.target.value)}
                />
              </div>
            )}
          </section>
        )}

        {/* Section 9: Visit & Verification Remarks + Recommendation (Orange) */}
        {currentStep.id === 'remarks' && (isEnabled('visitRemarks') || isEnabled('recommendation')) && (
          <section className="bg-white border border-orange-200 border-l-4 border-l-orange-600 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
            <h3 className="text-base font-semibold text-orange-900 pb-2 border-b border-orange-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-orange-600 shrink-0" />
              <span>ভিজিট ও যাচাই সংক্রান্ত মন্তব্য</span>
            </h3>

            {isEnabled('visitRemarks') && (
              <OutlinedTextarea
                label="ভিজিট ও যাচাই মন্তব্য"
                rows={3}
                value={form.visitRemarks || ''}
                onChange={(e) => updateField('visitRemarks', e.target.value)}
              />
            )}

            {isEnabled('recommendation') && (
              <div className={isEnabled('visitRemarks') ? 'space-y-4 pt-4 border-t border-slate-100' : 'space-y-4'}>
                <label className="block text-sm font-medium text-slate-700">সুপারিশ</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {value: 'recommended', label: 'ঋণ প্রদানের জন্য সুপারিশ করা হলো'},
                      {value: 'further_verification', label: 'অধিকতর যাচাই প্রয়োজন'},
                      {value: 'not_recommended', label: 'ঋণ প্রদানের জন্য সুপারিশ করা হলো না'},
                    ] as const
                  ).map((opt) => {
                    const active = (form.recommendationStatus || '') === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          updateField('recommendationStatus', active ? '' : opt.value)
                        }
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-medium text-left transition-colors ${
                          active
                            ? 'bg-orange-700 text-white border-orange-700 shadow-sm'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-orange-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <OutlinedTextarea
                  label="সুপারিশ সংক্রান্ত মন্তব্য"
                  rows={2}
                  value={form.recommendationRemarks || ''}
                  onChange={(e) => updateField('recommendationRemarks', e.target.value)}
                />
              </div>
            )}
          </section>
        )}

        {/* Section 10: Dynamic Custom Fields (Fuchsia, shown on remarks step) */}
        {currentStep.id === 'remarks' && enabledCustomFields.length > 0 && (
          <section className="bg-white border border-fuchsia-200 border-l-4 border-l-fuchsia-600 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-semibold text-fuchsia-900 pb-2 border-b border-fuchsia-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-fuchsia-600 shrink-0" />
              <span>অতিরিক্ত কাস্টম ফিল্ডসমূহ</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {enabledCustomFields.map((cf) => {
                const val = form.customValues?.[cf.id] || '';
                if (cf.type === 'yesno') {
                  return (
                    <YesNoToggle
                      key={cf.id}
                      label={cf.label}
                      value={(val === 'হ্যাঁ' || val === 'না' ? val : '') as YesNoValue}
                      onChange={(next) => updateCustomField(cf.id, next)}
                    />
                  );
                }
                return (
                  <OutlinedInput
                    key={cf.id}
                    label={cf.label}
                    type={cf.type === 'number' ? 'text' : cf.type === 'date' ? 'date' : 'text'}
                    inputMode={cf.type === 'number' ? 'numeric' : undefined}
                    mono={cf.type === 'number' || cf.type === 'date'}
                    alwaysFloat={cf.type === 'date'}
                    value={val}
                    onChange={(e) => updateCustomField(cf.id, e.target.value)}
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* Section 11: Final Step - Project Photo (Emerald) */}
        {currentStep.id === 'projectPhoto' && isEnabled('projectPhoto') && (
          <section className="bg-white border border-emerald-200 border-l-4 border-l-emerald-700 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
            <h3 className="text-base font-semibold text-emerald-900 pb-2 border-b border-emerald-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-700 shrink-0" />
              <span>প্রকল্পের ছবি যুক্ত করুন</span>
            </h3>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleProjectPhotoSelected}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleProjectPhotoSelected}
              className="hidden"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>ক্যামেরায় সরাসরি ছবি তুলুন</span>
              </button>
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-700 bg-white hover:bg-emerald-50 text-emerald-900 text-sm font-semibold transition-colors disabled:opacity-60"
              >
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span>মোবাইলের গ্যালারি থেকে ছবি দিন</span>
              </button>
            </div>

            {photoBusy && (
              <p className="text-xs font-medium text-emerald-800">
                ছবিটি সুন্দরভাবে সেটআপ করা হচ্ছে...
              </p>
            )}

            {photoError && (
              <p className="text-xs font-medium text-rose-700">{photoError}</p>
            )}

            {form.projectPhoto ? (
              <div className="p-4 rounded-xl bg-white border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    সংযুক্ত প্রকল্পের ছবি
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={photoBusy}
                      onClick={handleRotateProjectPhoto}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>ঘোরান</span>
                    </button>
                    <button
                      type="button"
                      disabled={photoBusy}
                      onClick={() => updateField('projectPhoto', '')}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
                    </button>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 flex items-center justify-center overflow-hidden">
                  <img
                    src={form.projectPhoto}
                    alt="প্রকল্পের ছবি"
                    className="max-h-[320px] w-auto object-contain rounded"
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-emerald-300 bg-white/80 p-6 text-center text-sm text-slate-500">
                প্রকল্পের ছবি এখনো যুক্ত করা হয়নি। উপরের বাটন থেকে ছবি তুলুন বা গ্যালারি থেকে নির্বাচন করুন।
              </div>
            )}
          </section>
        )}

        {/* Step Navigation & Final Save Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2.5">
            {!isFirstStep && (
              <button
                type="button"
                onClick={() => goToStep(safeStepIndex - 1)}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>পূর্ববর্তী</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ফর্ম খালি করুন</span>
            </button>
          </div>

          <div className="flex items-center justify-end">
            {!isLastStep ? (
              <button
                type="button"
                onClick={() => goToStep(safeStepIndex + 1)}
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors whitespace-nowrap shadow-sm"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'আপডেট'}</span>
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};
