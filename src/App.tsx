import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ClipboardList,
  FilePlus2,
  Home,
  MessageSquareText,
  RefreshCw,
  Settings,
  WifiOff,
  BookOpen,
  ListChecks,
} from 'lucide-react';
import type {BranchData, BranchInfo, FieldSettings, LoanVisitRecord} from './types';
import {
  enterBranch,
  listSavedBranches,
  loadActiveBranch,
  mergeVisitLists,
  saveBranchData,
  setActiveBranchKey,
  syncAllPendingBranches,
  syncBranchToServer,
} from './lib/storage';
import {
  ensureVisitsHaveSerialNos,
  getCurrentMonthKey,
  getNextVisitSerialNo,
} from './lib/dateUtils';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {BranchEntryScreen} from './components/BranchEntryScreen';
import {DashboardView} from './components/DashboardView';
import {LoanVisitForm} from './components/LoanVisitForm';
import {RegisterView} from './components/RegisterView';
import {VisitListView} from './components/VisitListView';
import {AdviceListView} from './components/AdviceListView';
import {SettingsView} from './components/SettingsView';
import {PWAInstallButton} from './components/PWAInstallButton';
import {applyAppUpdate, onAppUpdateReady} from './lib/appUpdater';

type NavTab = 'home' | 'visit' | 'list' | 'advice' | 'settings';
type ListSubTab = 'chooser' | 'register' | 'visitList';

export default function App() {
  const isOnline = useOnlineStatus();
  const [initializing, setInitializing] = useState(true);
  const [branch, setBranch] = useState<BranchData | null>(null);
  const [savedBranches, setSavedBranches] = useState<BranchData[]>([]);
  const [switchingBranch, setSwitchingBranch] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [listSubTab, setListSubTab] = useState<ListSubTab>('chooser');
  const [editingRecord, setEditingRecord] = useState<LoanVisitRecord | null>(null);
  const [currentMonthKey, setCurrentMonthKey] = useState(() => getCurrentMonthKey());
  const [updatePending, setUpdatePending] = useState(false);
  const activeTabRef = useRef<NavTab>('home');

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    return onAppUpdateReady(() => {
      if (activeTabRef.current === 'visit') {
        setUpdatePending(true);
      } else {
        void applyAppUpdate();
      }
    });
  }, []);

  const refreshSavedBranches = useCallback(async () => {
    const list = await listSavedBranches();
    setSavedBranches(list);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [activeRaw, list] = await Promise.all([
          loadActiveBranch(),
          listSavedBranches(),
        ]);
        let active = activeRaw;
        if (active) {
          const ensured = ensureVisitsHaveSerialNos(
            active.visits,
            active.branchInfo.branchCode
          );
          if (ensured.changed) {
            active = await saveBranchData({
              ...active,
              visits: ensured.visits,
            });
          }
        }
        if (!cancelled) {
          setBranch(active);
          setSavedBranches(list);
        }
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Midnight monthly rollover check (clears চলতি মাসে automatically at 12:00 AM on new month)
  useEffect(() => {
    const checkMonth = () => {
      const next = getCurrentMonthKey();
      setCurrentMonthKey((prev) => (prev !== next ? next : prev));
    };
    const timer = setInterval(checkMonth, 30000);
    window.addEventListener('focus', checkMonth);
    document.addEventListener('visibilitychange', checkMonth);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkMonth);
      document.removeEventListener('visibilitychange', checkMonth);
    };
  }, []);

  // Sync offline edits automatically when online
  useEffect(() => {
    if (!isOnline) return;
    void (async () => {
      await syncAllPendingBranches();
      if (branch) {
        const refreshed = await loadActiveBranch();
        if (refreshed) setBranch(refreshed);
      }
      await refreshSavedBranches();
    })();
  }, [isOnline]);

  const handleEnterBranch = async (info: Omit<BranchInfo, 'updatedAt'>) => {
    let loaded = await enterBranch(info);
    const ensured = ensureVisitsHaveSerialNos(
      loaded.visits,
      loaded.branchInfo.branchCode
    );
    if (ensured.changed) {
      loaded = await saveBranchData({...loaded, visits: ensured.visits});
    }
    setBranch(loaded);
    setSwitchingBranch(false);
    setActiveTab('home');
    setEditingRecord(null);
    await refreshSavedBranches();
  };

  const handleSaveVisit = async (record: LoanVisitRecord) => {
    if (!branch) return;
    const finalSerialNo =
      (record.serialNo || '').trim() ||
      getNextVisitSerialNo(
        branch.branchInfo.branchCode,
        record.date,
        branch.visits,
        record.id
      );
    const finalRecord: LoanVisitRecord = {
      ...record,
      serialNo: finalSerialNo,
    };

    const exists = branch.visits.some((v) => v.id === finalRecord.id);
    const nextVisits = exists
      ? branch.visits.map((v) => (v.id === finalRecord.id ? finalRecord : v))
      : [finalRecord, ...branch.visits];

    const saved = await saveBranchData({
      ...branch,
      visits: nextVisits,
    });
    setBranch(saved);
    setEditingRecord(null);
    await refreshSavedBranches();
  };

  const handleToggleApprove = async (visitId: string) => {
    if (!branch) return;
    const now = new Date().toISOString();
    const nextVisits = branch.visits.map((v) =>
      v.id === visitId ? {...v, approved: !v.approved, updatedAt: now} : v
    );
    const saved = await saveBranchData({...branch, visits: nextVisits});
    setBranch(saved);
  };

  const handleDeleteVisit = async (visitId: string) => {
    if (!branch) return;
    const now = new Date().toISOString();
    const nextVisits = branch.visits.map((v) =>
      v.id === visitId ? {...v, deleted: true, updatedAt: now} : v
    );
    const saved = await saveBranchData({...branch, visits: nextVisits});
    setBranch(saved);
  };

  const handleSaveAdvice = async (visitId: string, adviceText: string) => {
    if (!branch) return;
    const now = new Date().toISOString();
    const nextVisits = branch.visits.map((v) =>
      v.id === visitId ? {...v, advice: adviceText, updatedAt: now} : v
    );
    const saved = await saveBranchData({...branch, visits: nextVisits});
    setBranch(saved);
  };

  const handleUpdateBranchInfo = async (info: BranchInfo) => {
    if (!branch) return;
    const saved = await saveBranchData({
      ...branch,
      branchInfo: info,
    });
    setBranch(saved);
    await refreshSavedBranches();
  };

  const handleUpdateFieldSettings = async (nextSettings: FieldSettings) => {
    if (!branch) return;
    const saved = await saveBranchData({
      ...branch,
      fieldSettings: nextSettings,
    });
    setBranch(saved);
    await refreshSavedBranches();
  };

  const handleSyncNow = async (): Promise<boolean> => {
    if (!branch) return false;
    const synced = await syncBranchToServer(branch);
    if (synced) {
      setBranch(synced);
      return true;
    }
    return false;
  };

  const handleImportVisits = async (incoming: BranchData) => {
    if (!branch) return;
    const mergedVisits = mergeVisitLists(branch.visits, incoming.visits || []);
    const ensured = ensureVisitsHaveSerialNos(
      mergedVisits,
      branch.branchInfo.branchCode
    );
    const saved = await saveBranchData({
      ...branch,
      visits: ensured.visits,
      fieldSettings: incoming.fieldSettings || branch.fieldSettings,
    });
    setBranch(saved);
    await refreshSavedBranches();
  };

  const handleSwitchBranchRequest = async () => {
    await refreshSavedBranches();
    setSwitchingBranch(true);
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <img
            src="/app-icon.png"
            alt="ঋনী যাচাই"
            className="w-12 h-12 rounded-xl object-cover mx-auto shadow-sm"
          />
          <p className="text-sm font-medium text-slate-600">ঋনী যাচাই লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (!branch || switchingBranch) {
    return (
      <BranchEntryScreen
        savedBranches={savedBranches}
        initialInfo={switchingBranch ? null : branch?.branchInfo}
        onEnter={handleEnterBranch}
        onCancel={
          switchingBranch && branch
            ? () => setSwitchingBranch(false)
            : undefined
        }
      />
    );
  }

  const navItems: Array<{id: NavTab; label: string; icon: React.ComponentType<{className?: string}>}> = [
    {id: 'home', label: 'হোম', icon: Home},
    {id: 'visit', label: 'ঋণ যাচাই', icon: FilePlus2},
    {id: 'list', label: 'তালিকা', icon: ClipboardList},
    {id: 'advice', label: 'পরামর্শ', icon: MessageSquareText},
    {id: 'settings', label: 'সেটিং', icon: Settings},
  ];

  const selectTab = (tab: NavTab) => {
    setActiveTab(tab);
    if (tab === 'list') {
      setListSubTab('chooser');
    }
    if (tab !== 'visit') {
      setEditingRecord(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="p-5 border-b border-slate-200 flex items-center gap-3">
          <img
            src="/app-icon.png"
            alt="ঋনী যাচাই"
            className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900 truncate">ঋনী যাচাই</h1>
            <p className="text-xs text-slate-500 truncate">{branch.branchInfo.orgName}</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-800 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>

                {item.id === 'list' && activeTab === 'list' && (
                  <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-1">
                    <button
                      type="button"
                      onClick={() => setListSubTab('register')}
                      className={`w-full min-h-[38px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        listSubTab === 'register'
                          ? 'bg-emerald-50 text-emerald-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>রেজিষ্ট্রার</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setListSubTab('visitList')}
                      className={`w-full min-h-[38px] flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        listSubTab === 'visitList'
                          ? 'bg-emerald-50 text-emerald-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <ListChecks className="w-3.5 h-3.5" />
                      <span>ঋণ যাচাই তালিকা</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="text-xs text-slate-600 space-y-0.5">
            <p className="font-semibold text-slate-800 truncate">
              শাখা: {branch.branchInfo.branchName || '—'}
            </p>
            <p className="font-mono tabular-nums">কোড: {branch.branchInfo.branchCode}</p>
          </div>
          {!isOnline && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>অফলাইন মোড চালু</span>
            </div>
          )}
          <PWAInstallButton />
          <button
            type="button"
            onClick={async () => {
              await setActiveBranchKey(null);
              await handleSwitchBranchRequest();
            }}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
          >
            শাখা পরিবর্তন করুন
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (Compact <= 52px) */}
      <header className="no-print lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/app-icon.png"
            alt="ঋনী যাচাই"
            className="w-8 h-8 rounded-lg object-cover shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 truncate">ঋনী যাচাই</h1>
            <p className="text-[11px] text-slate-500 truncate">
              {branch.branchInfo.orgName} · {branch.branchInfo.branchCode}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-1 rounded-md">
              <WifiOff className="w-3 h-3" />
              অফলাইন
            </span>
          )}
          <PWAInstallButton />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-8">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          {updatePending && (
            <div className="no-print mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-emerald-950">
                অ্যাপের নতুন আপডেট পাওয়া গেছে।
              </span>
              <button
                type="button"
                onClick={() => void applyAppUpdate()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>এখনই আপডেট করুন</span>
              </button>
            </div>
          )}
          {activeTab === 'home' && (
            <DashboardView
              branch={branch}
              currentMonthKey={currentMonthKey}
              onNavigateVisitForm={() => {
                setEditingRecord(null);
                setActiveTab('visit');
              }}
              onNavigateList={() => {
                setActiveTab('list');
                setListSubTab('visitList');
              }}
              onToggleApprove={handleToggleApprove}
            />
          )}

          {activeTab === 'visit' && (
            <LoanVisitForm
              branchInfo={branch.branchInfo}
              fieldSettings={branch.fieldSettings}
              existingVisits={branch.visits}
              editingRecord={editingRecord}
              onSave={handleSaveVisit}
              onCancelEdit={() => {
                setEditingRecord(null);
                setActiveTab('list');
                setListSubTab('visitList');
              }}
            />
          )}

          {activeTab === 'list' && (
            <div className="space-y-6">
              <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">তালিকা</h2>
                </div>

                {listSubTab !== 'chooser' && (
                  <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1 gap-1 self-start">
                    <button
                      type="button"
                      onClick={() => setListSubTab('register')}
                      className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        listSubTab === 'register'
                          ? 'bg-emerald-800 text-white'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      রেজিষ্ট্রার
                    </button>
                    <button
                      type="button"
                      onClick={() => setListSubTab('visitList')}
                      className={`min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        listSubTab === 'visitList'
                          ? 'bg-emerald-800 text-white'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      ঋণ যাচাই তালিকা
                    </button>
                  </div>
                )}
              </div>

              {listSubTab === 'chooser' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
                  <button
                    type="button"
                    onClick={() => setListSubTab('register')}
                    className="bg-white border border-slate-200 hover:border-emerald-700 rounded-2xl p-6 text-left transition-colors group"
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-900">
                      রেজিষ্ট্রার
                    </h3>
                  </button>

                  <button
                    type="button"
                    onClick={() => setListSubTab('visitList')}
                    className="bg-white border border-slate-200 hover:border-emerald-700 rounded-2xl p-6 text-left transition-colors group"
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                      <ListChecks className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-900">
                      ঋণ যাচাই তালিকা
                    </h3>
                  </button>
                </div>
              )}

              {listSubTab === 'register' && <RegisterView branch={branch} />}

              {listSubTab === 'visitList' && (
                <VisitListView
                  branch={branch}
                  onEdit={(record) => {
                    setEditingRecord(record);
                    setActiveTab('visit');
                  }}
                  onDelete={handleDeleteVisit}
                  onToggleApprove={handleToggleApprove}
                />
              )}
            </div>
          )}

          {activeTab === 'advice' && (
            <AdviceListView
              branch={branch}
              onSaveAdvice={handleSaveAdvice}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              branch={branch}
              onUpdateBranchInfo={handleUpdateBranchInfo}
              onSwitchBranch={handleSwitchBranchRequest}
              onUpdateFieldSettings={handleUpdateFieldSettings}
              onSyncNow={handleSyncNow}
              onImportVisits={handleImportVisits}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                active ? 'text-emerald-800 font-semibold' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
