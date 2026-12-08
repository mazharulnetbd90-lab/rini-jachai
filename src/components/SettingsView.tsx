import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeftRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Hash,
  Pencil,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  STANDARD_FIELDS,
  type BranchData,
  type BranchInfo,
  type CustomFieldDef,
  type OfficerEntry,
  type SamityEntry,
} from '../types';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {PWAInstallButton} from './PWAInstallButton';
import {applyAppUpdate, checkForAppUpdate} from '../lib/appUpdater';
import {sortSamitiesByCode} from '../lib/dateUtils';

interface SettingsViewProps {
  branch: BranchData;
  onUpdateBranchInfo: (info: BranchInfo) => Promise<void>;
  onSwitchBranch: () => void;
  onUpdateFieldSettings: (next: BranchData['fieldSettings']) => Promise<void>;
  onSyncNow: () => Promise<boolean>;
  onImportVisits: (incoming: BranchData) => Promise<void>;
}

type SettingsTab =
  | 'branchCode'
  | 'branchInfo'
  | 'samity'
  | 'officer'
  | 'fields'
  | 'backup';

export const SettingsView: React.FC<SettingsViewProps> = ({
  branch,
  onUpdateBranchInfo,
  onSwitchBranch,
  onUpdateFieldSettings,
  onSyncNow,
  onImportVisits,
}) => {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<SettingsTab>('branchCode');

  const [orgName, setOrgName] = useState(branch.branchInfo.orgName);
  const [branchName, setBranchName] = useState(branch.branchInfo.branchName);
  const [branchCode, setBranchCode] = useState(branch.branchInfo.branchCode);
  const [managerName, setManagerName] = useState(branch.branchInfo.managerName);

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldDef['type']>('text');
  const [samityNameInput, setSamityNameInput] = useState('');
  const [samityCodeInput, setSamityCodeInput] = useState('');
  const [editingSamityId, setEditingSamityId] = useState<string | null>(null);
  const [editSamityName, setEditSamityName] = useState('');
  const [editSamityCode, setEditSamityCode] = useState('');
  const [officerNameInput, setOfficerNameInput] = useState('');
  const [officerPinInput, setOfficerPinInput] = useState('');
  const [editingOfficerId, setEditingOfficerId] = useState<string | null>(null);
  const [editOfficerName, setEditOfficerName] = useState('');
  const [editOfficerPin, setEditOfficerPin] = useState('');
  const [notice, setNotice] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrgName(branch.branchInfo.orgName);
    setBranchName(branch.branchInfo.branchName);
    setBranchCode(branch.branchInfo.branchCode);
    setManagerName(branch.branchInfo.managerName);
  }, [
    branch.key,
    branch.branchInfo.orgName,
    branch.branchInfo.branchName,
    branch.branchInfo.branchCode,
    branch.branchInfo.managerName,
  ]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleSaveBranchCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextCode = branchCode.trim();
    if (!nextCode) {
      showNotice('অনুগ্রহ করে শাখা কোড লিখুন।');
      return;
    }
    await onUpdateBranchInfo({
      ...branch.branchInfo,
      branchCode: nextCode,
      updatedAt: new Date().toISOString(),
    });
    showNotice('শাখা কোড সফলভাবে পরিবর্তন করা হয়েছে।');
  };

  const handleSaveBranchInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateBranchInfo({
      ...branch.branchInfo,
      orgName: orgName.trim() || branch.branchInfo.orgName,
      branchName: branchName.trim(),
      branchCode: branch.branchInfo.branchCode,
      managerName: managerName.trim(),
      orgLogo: branch.branchInfo.orgLogo,
      updatedAt: new Date().toISOString(),
    });
    showNotice('শাখার তথ্য সফলভাবে হালনাগাদ করা হয়েছে।');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const maxW = 280;
            const maxH = 120;
            const scale = Math.min(1, maxW / img.width, maxH / img.height);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('canvas_error'));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/png'));
          };
          img.onerror = () => reject(new Error('image_load_error'));
          img.src = String(reader.result || '');
        };
        reader.onerror = () => reject(new Error('file_read_error'));
        reader.readAsDataURL(file);
      });
      await onUpdateBranchInfo({
        ...branch.branchInfo,
        orgName: orgName.trim() || branch.branchInfo.orgName,
        branchName: branchName.trim(),
        branchCode: branch.branchInfo.branchCode,
        managerName: managerName.trim(),
        orgLogo: dataUrl,
        updatedAt: new Date().toISOString(),
      });
      showNotice('সংস্থার লোগো সফলভাবে আপলোড হয়েছে।');
    } catch {
      showNotice('সঠিক ছবির ফাইল নির্বাচন করুন।');
    } finally {
      e.target.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    await onUpdateBranchInfo({
      ...branch.branchInfo,
      orgName: orgName.trim() || branch.branchInfo.orgName,
      branchName: branchName.trim(),
      branchCode: branch.branchInfo.branchCode,
      managerName: managerName.trim(),
      orgLogo: undefined,
      updatedAt: new Date().toISOString(),
    });
    showNotice('সংস্থার লোগো মুছে ফেলা হয়েছে।');
  };

  const handleToggleStandardField = async (fieldKey: string) => {
    const disabled = branch.fieldSettings.disabledStandardFields;
    const exists = disabled.includes(fieldKey);
    const nextDisabled = exists
      ? disabled.filter((k) => k !== fieldKey)
      : [...disabled, fieldKey];
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      disabledStandardFields: nextDisabled,
    });
  };

  const handleAddCustomField = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newFieldLabel.trim();
    if (!label) return;
    const newField: CustomFieldDef = {
      id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label,
      type: newFieldType,
      enabled: true,
      createdAt: new Date().toISOString(),
    };
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      customFields: [...branch.fieldSettings.customFields, newField],
    });
    setNewFieldLabel('');
    setNewFieldType('text');
    showNotice(`"${label}" নতুন ফিল্ডটি ঋণ যাচাই ফর্মে যুক্ত হয়েছে।`);
  };

  const handleToggleCustomField = async (fieldId: string) => {
    const nextCustom = branch.fieldSettings.customFields.map((f) =>
      f.id === fieldId ? {...f, enabled: !f.enabled} : f
    );
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      customFields: nextCustom,
    });
  };

  const handleDeleteCustomField = async (fieldId: string) => {
    const nextCustom = branch.fieldSettings.customFields.filter((f) => f.id !== fieldId);
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      customFields: nextCustom,
    });
  };

  const handleAddSamity = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = samityNameInput.trim();
    const code = samityCodeInput.trim();
    if (!name && !code) return;
    const entry: SamityEntry = {
      id: `sm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      code,
      createdAt: new Date().toISOString(),
    };
    const existing = branch.fieldSettings.samities || [];
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      samities: sortSamitiesByCode([...existing, entry]),
    });
    setSamityNameInput('');
    setSamityCodeInput('');
    showNotice(`"${name || code}" সমিতিটি সফলভাবে যুক্ত হয়েছে।`);
  };

  const handleDeleteSamity = async (samityId: string) => {
    const existing = branch.fieldSettings.samities || [];
    if (editingSamityId === samityId) {
      setEditingSamityId(null);
    }
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      samities: existing.filter((s) => s.id !== samityId),
    });
  };

  const startEditSamity = (sm: SamityEntry) => {
    setEditingSamityId(sm.id);
    setEditSamityName(sm.name || '');
    setEditSamityCode(sm.code || '');
  };

  const handleSaveEditSamity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSamityId) return;
    const name = editSamityName.trim();
    const code = editSamityCode.trim();
    if (!name && !code) return;
    const existing = branch.fieldSettings.samities || [];
    const updated = existing.map((s) =>
      s.id === editingSamityId ? {...s, name, code} : s
    );
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      samities: sortSamitiesByCode(updated),
    });
    setEditingSamityId(null);
    showNotice('সমিতির তথ্য সফলভাবে সংশোধন করা হয়েছে।');
  };

  const handleAddOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = officerNameInput.trim();
    const pin = officerPinInput.trim();
    if (!name && !pin) return;
    const entry: OfficerEntry = {
      id: `of_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      pin,
      createdAt: new Date().toISOString(),
    };
    const existing = branch.fieldSettings.officers || [];
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      officers: [...existing, entry],
    });
    setOfficerNameInput('');
    setOfficerPinInput('');
    showNotice(`"${name || pin}" কর্মী সফলভাবে যুক্ত হয়েছে।`);
  };

  const handleDeleteOfficer = async (officerId: string) => {
    const existing = branch.fieldSettings.officers || [];
    if (editingOfficerId === officerId) {
      setEditingOfficerId(null);
    }
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      officers: existing.filter((o) => o.id !== officerId),
    });
  };

  const startEditOfficer = (off: OfficerEntry) => {
    setEditingOfficerId(off.id);
    setEditOfficerName(off.name || '');
    setEditOfficerPin(off.pin || '');
  };

  const handleSaveEditOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOfficerId) return;
    const name = editOfficerName.trim();
    const pin = editOfficerPin.trim();
    if (!name && !pin) return;
    const existing = branch.fieldSettings.officers || [];
    const updated = existing.map((o) =>
      o.id === editingOfficerId ? {...o, name, pin} : o
    );
    await onUpdateFieldSettings({
      ...branch.fieldSettings,
      officers: updated,
    });
    setEditingOfficerId(null);
    showNotice('কর্মীর তথ্য সফলভাবে সংশোধন করা হয়েছে।');
  };

  const handleSyncClick = async () => {
    setSyncing(true);
    try {
      const ok = await onSyncNow();
      showNotice(
        ok
          ? 'সকল তথ্য সার্ভারের সাথে সফলভাবে সিঙ্ক হয়েছে।'
          : 'বর্তমানে অফলাইন বা সার্ভার সংযোগ পাওয়া যায়নি; তথ্য ডিভাইসে সংরক্ষিত আছে।'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(branch, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rini_jachai_backup_${branch.branchInfo.branchCode}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BranchData;
      if (parsed && Array.isArray(parsed.visits)) {
        await onImportVisits(parsed);
        showNotice('ব্যাকআপ ফাইল থেকে তথ্য সফলভাবে পুনরুদ্ধার করা হয়েছে।');
      }
    } catch {
      showNotice('সঠিক ব্যাকআপ JSON ফাইল নির্বাচন করুন।');
    } finally {
      e.target.value = '';
    }
  };

  const tabs: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }> = [
    {id: 'branchCode', label: 'শাখা কোড পরিবর্তন করুন', icon: Hash},
    {id: 'branchInfo', label: 'শাখার তথ্য হালনাগাদ', icon: Building2},
    {id: 'samity', label: 'সমিতির নাম ও কোড যুক্ত করুন', icon: Users},
    {id: 'officer', label: 'কর্মী যুক্ত করুন', icon: UserPlus},
    {
      id: 'fields',
      label: 'নতুন ফিল্ড তৈরি ও পুরাতন ফিল্ড বাতিল/চালু',
      icon: SlidersHorizontal,
    },
    {id: 'backup', label: 'সিঙ্ক ও ব্যাকআপ', icon: RefreshCw},
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">সেটিং</h2>
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton />
        </div>
      </div>

      {/* Distinct Settings Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-100' : 'text-emerald-700'}`} />
              <span className="leading-snug">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Tab 1: Change Branch Code / Switch Branch */}
      {activeTab === 'branchCode' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
          <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
            শাখা কোড পরিবর্তন করুন
          </h3>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div>
              <span className="block text-xs text-slate-500">সংস্থার নাম</span>
              <span className="font-semibold text-slate-900">{branch.branchInfo.orgName || '—'}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">শাখার নাম</span>
              <span className="font-semibold text-slate-900">{branch.branchInfo.branchName || '—'}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">বর্তমান শাখা কোড</span>
              <span className="font-semibold font-mono tabular-nums text-emerald-800">
                {branch.branchInfo.branchCode || '—'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveBranchCode} className="space-y-4">
            <div className="max-w-sm">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                নতুন শাখা কোড
              </label>
              <input
                type="text"
                value={branchCode}
                onChange={(e) => setBranchCode(e.target.value)}
                placeholder="নতুন শাখা কোড লিখুন"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors"
              >
                শাখা কোড সংরক্ষণ করুন
              </button>
              <button
                type="button"
                onClick={onSwitchBranch}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 whitespace-nowrap"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>অন্য শাখায় পরিবর্তন করুন</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 2: Update Branch Info */}
      {activeTab === 'branchInfo' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100 mb-4">
            শাখার তথ্য হালনাগাদ
          </h3>
          <form onSubmit={handleSaveBranchInfo} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">সংস্থার নাম</label>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">শাখার নাম</label>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">শাখা ব্যবস্থাপক এর নাম</label>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-slate-100">
              <label className="block text-sm font-medium text-slate-700 mb-2">সংস্থার লোগো</label>
              <div className="flex flex-wrap items-center gap-4">
                {branch.branchInfo.orgLogo ? (
                  <div className="p-2 border border-slate-200 rounded-xl bg-white">
                    <img
                      src={branch.branchInfo.orgLogo}
                      alt="সংস্থার লোগো"
                      className="h-12 max-w-[160px] object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-12 px-4 rounded-xl border border-dashed border-slate-300 flex items-center text-xs text-slate-500">
                    কোনো লোগো যুক্ত নেই
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{branch.branchInfo.orgLogo ? 'লোগো পরিবর্তন করুন' : 'লোগো আপলোড করুন'}</span>
                  </button>
                  {branch.branchInfo.orgLogo && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-sm font-medium text-rose-700"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>মুছুন</span>
                    </button>
                  )}
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div className="sm:col-span-2 flex justify-end pt-1">
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors"
              >
                তথ্য সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 3: Samity Name & Code Directory */}
      {activeTab === 'samity' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
            সমিতির নাম ও কোড যুক্ত করুন
          </h3>

          <form onSubmit={handleAddSamity} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={samityNameInput}
              onChange={(e) => setSamityNameInput(e.target.value)}
              placeholder="সমিতির নাম লিখুন"
              className="min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              value={samityCodeInput}
              onChange={(e) => setSamityCodeInput(e.target.value)}
              placeholder="সমিতি কোড লিখুন"
              className="min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl"
            />
            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>সমিতি যুক্ত করুন</span>
            </button>
          </form>

          {(branch.fieldSettings.samities?.length || 0) > 0 ? (
            <div className="pt-2 border-t border-slate-100 divide-y divide-slate-100">
              {sortSamitiesByCode(branch.fieldSettings.samities || []).map((sm) =>
                editingSamityId === sm.id ? (
                  <form
                    key={sm.id}
                    onSubmit={handleSaveEditSamity}
                    className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={editSamityName}
                      onChange={(e) => setEditSamityName(e.target.value)}
                      placeholder="সমিতির নাম"
                      className="min-h-[38px] px-3 py-1.5 text-sm bg-white border border-emerald-500 rounded-lg"
                    />
                    <input
                      type="text"
                      value={editSamityCode}
                      onChange={(e) => setEditSamityCode(e.target.value)}
                      placeholder="সমিতি কোড"
                      className="min-h-[38px] px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-emerald-500 rounded-lg"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="submit"
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>সংরক্ষণ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSamityId(null)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>বাতিল</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div key={sm.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {sm.name || '—'}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        কোড: {sm.code || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditSamity(sm)}
                        title="সমিতি ইডিট করুন"
                        className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>ইডিট</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSamity(sm.id)}
                        title="সমিতি মুছুন"
                        className="min-h-[36px] p-2 rounded-lg border border-slate-200 text-rose-700 hover:bg-rose-50 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 pt-2">এখনো কোনো সমিতি যুক্ত করা হয়নি।</p>
          )}
        </section>
      )}

      {/* Tab 4: Officer Name & PIN Directory */}
      {activeTab === 'officer' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
            কর্মী যুক্ত করুন
          </h3>

          <form onSubmit={handleAddOfficer} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={officerNameInput}
              onChange={(e) => setOfficerNameInput(e.target.value)}
              placeholder="কর্মীর নাম লিখুন"
              className="min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              value={officerPinInput}
              onChange={(e) => setOfficerPinInput(e.target.value)}
              placeholder="পিন নং লিখুন"
              className="min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-xl"
            />
            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>কর্মী যুক্ত করুন</span>
            </button>
          </form>

          {(branch.fieldSettings.officers?.length || 0) > 0 ? (
            <div className="pt-2 border-t border-slate-100 divide-y divide-slate-100">
              {branch.fieldSettings.officers?.map((of) =>
                editingOfficerId === of.id ? (
                  <form
                    key={of.id}
                    onSubmit={handleSaveEditOfficer}
                    className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={editOfficerName}
                      onChange={(e) => setEditOfficerName(e.target.value)}
                      placeholder="কর্মীর নাম"
                      className="min-h-[38px] px-3 py-1.5 text-sm bg-white border border-emerald-500 rounded-lg"
                    />
                    <input
                      type="text"
                      value={editOfficerPin}
                      onChange={(e) => setEditOfficerPin(e.target.value)}
                      placeholder="পিন নং"
                      className="min-h-[38px] px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-emerald-500 rounded-lg"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="submit"
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>সংরক্ষণ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingOfficerId(null)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>বাতিল</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div key={of.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {of.name || '—'}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        পিন: {of.pin || '—'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditOfficer(of)}
                        title="কর্মী ইডিট করুন"
                        className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>ইডিট</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOfficer(of.id)}
                        title="কর্মী মুছুন"
                        className="min-h-[36px] p-2 rounded-lg border border-slate-200 text-rose-700 hover:bg-rose-50 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 pt-2">এখনো কোনো কর্মী যুক্ত করা হয়নি।</p>
          )}
        </section>
      )}

      {/* Tab 5: Create New Custom Fields & Cancel/Restore Standard Fields */}
      {activeTab === 'fields' && (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
              ঋণ যাচাই ফর্মে নতুন ফিল্ড তৈরি
            </h3>

            <form onSubmit={handleAddCustomField} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="নতুন ফিল্ডের নাম লিখুন (যেমন: এনআইডি নং)"
                className="sm:col-span-1 min-h-[42px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl"
              />
              <select
                value={newFieldType}
                onChange={(e) => setNewFieldType(e.target.value as CustomFieldDef['type'])}
                className="min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
              >
                <option value="text">টেক্সট (লেখা)</option>
                <option value="number">সংখ্যা / টাকা</option>
                <option value="yesno">হ্যাঁ / না</option>
                <option value="date">তারিখ</option>
              </select>
              <button
                type="submit"
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন ফিল্ড যুক্ত করুন</span>
              </button>
            </form>

            {branch.fieldSettings.customFields.length > 0 && (
              <div className="pt-2 border-t border-slate-100 divide-y divide-slate-100">
                {branch.fieldSettings.customFields.map((cf) => (
                  <div key={cf.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{cf.label}</p>
                      <p className="text-xs text-slate-500">
                        ধরন:{' '}
                        {cf.type === 'text'
                          ? 'টেক্সট'
                          : cf.type === 'number'
                            ? 'সংখ্যা'
                            : cf.type === 'yesno'
                              ? 'হ্যাঁ / না'
                              : 'তারিখ'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleCustomField(cf.id)}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                          cf.enabled
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {cf.enabled ? 'চালু আছে' : 'বাতিলকৃত'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomField(cf.id)}
                        title="স্থায়ীভাবে মুছুন"
                        className="min-h-[36px] p-2 rounded-lg border border-slate-200 text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
              পুরাতন ফিল্ড বাতিল বা চালু করুন
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {STANDARD_FIELDS.map((field) => {
                const isCancelled = branch.fieldSettings.disabledStandardFields.includes(field.key);
                return (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{field.label}</p>
                      <p className="text-xs text-slate-500">{field.section}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleStandardField(field.key)}
                      className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold border shrink-0 transition-colors ${
                        isCancelled
                          ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50'
                      }`}
                    >
                      {isCancelled ? 'বাতিল (চালু করুন)' : 'চালু (বাতিল করুন)'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Tab 6: Online Sync, Offline Backup & App Update */}
      {activeTab === 'backup' && (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
              অনলাইন সিঙ্ক ও অফলাইন ব্যাকআপ
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={syncing || !isOnline}
                onClick={handleSyncClick}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{isOnline ? 'সার্ভারের সাথে সিঙ্ক করুন' : 'অফলাইন মোডে আছেন'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportBackup}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
              >
                <Download className="w-4 h-4" />
                <span>ব্যাকআপ ডাউনলোড (JSON)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
              >
                <Upload className="w-4 h-4" />
                <span>ব্যাকআপ পুনরুদ্ধার</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-700" />
              <span>ওয়েব লিংক ও অ্যান্ড্রয়েড অ্যাপ (PWA / APK) আপডেট</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              শেয়ারকৃত ওয়েব লিংক থেকে Chrome-এ ইনস্টল করা অ্যাপ কিংবা এই ওয়েব লিংকযুক্ত APK চালু করলে নতুন আপডেট ইন্টারনেট সংযোগ পেলেই স্বয়ংক্রিয়ভাবে যুক্ত হবে।
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={checkingUpdate || !isOnline}
                onClick={async () => {
                  setCheckingUpdate(true);
                  try {
                    const res = await checkForAppUpdate();
                    if (res === 'updated') {
                      showNotice('নতুন আপডেট পাওয়া গেছে, অ্যাপ রিলোড হচ্ছে...');
                      await applyAppUpdate();
                    } else if (res === 'offline') {
                      showNotice('আপডেট চেক করতে ইন্টারনেট সংযোগ প্রয়োজন।');
                    } else {
                      showNotice('অ্যাপটি সর্বশেষ ভার্সনে হালনাগাদ রয়েছে।');
                    }
                  } finally {
                    setCheckingUpdate(false);
                  }
                }}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>আপডেট চেক ও ইনস্টল করুন</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.origin);
                    showNotice('অ্যাপের ওয়েব লিংক কপি করা হয়েছে।');
                  } catch {
                    showNotice(window.location.origin);
                  }
                }}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
              >
                <Copy className="w-4 h-4" />
                <span>ওয়েব লিংক কপি করুন</span>
              </button>

              <PWAInstallButton />
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
