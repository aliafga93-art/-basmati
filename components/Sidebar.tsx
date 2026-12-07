import React from 'react';
import {
  Fingerprint,
  Layers,
  LayoutDashboard,
  AlertTriangle,
  SlidersHorizontal,
  FileSpreadsheet,
  FileUp,
  X,
  Sun,
  Moon,
  Clock,
  Check
} from 'lucide-react';
import { ImportedDataset, PunchRuleMode } from '../types';

export type ActiveTab = 'matrix' | 'summary' | 'deficiencies' | 'rules_compare';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  datasets: ImportedDataset[];
  activeDatasetId: string | null;
  onSelectDataset: (id: string) => void;
  onRemoveDataset: (id: string) => void;
  onTriggerUpload: () => void;
  ruleMode: PunchRuleMode;
  onSwitchRuleMode: (mode: PunchRuleMode) => void;
  onOpenSettings: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  hasActiveData: boolean;
  reviewNeededCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  datasets,
  activeDatasetId,
  onSelectDataset,
  onRemoveDataset,
  onTriggerUpload,
  ruleMode,
  onSwitchRuleMode,
  onOpenSettings,
  isDarkMode,
  onToggleTheme,
  hasActiveData,
  reviewNeededCount,
  mobileOpen,
  onCloseMobile
}) => {
  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'matrix', label: 'مصفوفة التدقيق', icon: <Layers className="w-4 h-4 shrink-0" /> },
    { id: 'summary', label: 'لوحة الملخص', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
    {
      id: 'deficiencies',
      label: 'سجل النواقص',
      icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
      count: hasActiveData && reviewNeededCount > 0 ? reviewNeededCount : undefined
    },
    { id: 'rules_compare', label: 'مقارنة القواعد', icon: <SlidersHorizontal className="w-4 h-4 shrink-0" /> }
  ];

  const handleNavClick = (id: ActiveTab) => {
    setActiveTab(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0B1120] border-l border-slate-200/90 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 select-none">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-600 dark:bg-teal-500/20 border border-teal-700/10 dark:border-teal-400/30 flex items-center justify-center text-white dark:text-teal-300 shrink-0">
            <Fingerprint className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              بصمتي
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              تدقيق الحضور والنوبات
            </div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
          aria-label="إغلاق القائمة"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
        {/* Primary Navigation */}
        <div>
          <div className="px-2.5 mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            أقسام التدقيق
          </div>
          <nav className="space-y-1" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const isDisabled = !hasActiveData;
              return (
                <button
                  key={item.id}
                  onClick={() => !isDisabled && handleNavClick(item.id)}
                  disabled={isDisabled}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    isDisabled
                      ? 'opacity-40 cursor-not-allowed text-slate-500 dark:text-slate-500'
                      : isActive
                      ? 'bg-teal-600/10 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={isActive && !isDisabled ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-300 font-semibold">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Isolated Datasets / Files Section */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.07]">
          <div className="px-2.5 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              ملفات البيانات ({datasets.length})
            </span>
            <button
              onClick={() => {
                onTriggerUpload();
                onCloseMobile();
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline focus-visible:outline-none"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>استيراد</span>
            </button>
          </div>

          {datasets.length === 0 ? (
            <div className="px-2.5 py-2 text-[11px] text-slate-500 dark:text-slate-500 leading-relaxed">
              لم يتم استيراد أي ملف بعد. كل ملف يُعالج بشكل مستقل عن الآخر.
            </div>
          ) : (
            <div className="space-y-1">
              {datasets.map((ds) => {
                const isSelected = ds.id === activeDatasetId;
                return (
                  <div
                    key={ds.id}
                    className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-slate-100 dark:bg-white/[0.06] border-slate-300/80 dark:border-white/15'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <button
                      onClick={() => {
                        onSelectDataset(ds.id);
                        onCloseMobile();
                      }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-right"
                      title={ds.fileName}
                    >
                      <FileSpreadsheet
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {ds.fileName}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {ds.isSample ? 'بيانات محاكاة تجريبية' : `${ds.rawRows.length} سجل · ${ds.importedAt}`}
                        </div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />}
                    </button>
                    <button
                      onClick={() => onRemoveDataset(ds.id)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 opacity-70 group-hover:opacity-100 transition-opacity shrink-0"
                      title={`إغلاق ${ds.fileName}`}
                      aria-label={`إغلاق ${ds.fileName}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Audit Rule Mode & Periods */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.07] space-y-3">
          <div className="px-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            نظام التدقيق المعتمد
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200/80 dark:border-white/[0.06]">
            <button
              onClick={() => onSwitchRuleMode('5_punches')}
              className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                ruleMode === '5_punches'
                  ? 'bg-white dark:bg-[#162033] text-slate-900 dark:text-white shadow-xs border border-slate-200/60 dark:border-white/10'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              5 بصمات
            </button>
            <button
              onClick={() => onSwitchRuleMode('3_punches')}
              className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                ruleMode === '3_punches'
                  ? 'bg-white dark:bg-[#162033] text-slate-900 dark:text-white shadow-xs border border-slate-200/60 dark:border-white/10'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              3 بصمات
            </button>
          </div>

          <button
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] hover:bg-slate-100 dark:hover:bg-white/[0.05] text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>تعديل أوقات الفترات</span>
            </span>
          </button>
        </div>
      </div>

      {/* Footer: Theme Segmented Switch & Shortcuts */}
      <div className="px-4 py-3.5 border-t border-slate-200/80 dark:border-white/[0.07] space-y-3">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200/80 dark:border-white/[0.06]">
          <button
            onClick={() => !isDarkMode && onToggleTheme()}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              isDarkMode
                ? 'bg-[#162033] text-white border border-white/10'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>داكن</span>
          </button>
          <button
            onClick={() => isDarkMode && onToggleTheme()}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              !isDarkMode
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>فاتح</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
          <span>بحث سريع: Ctrl+K</span>
          <span>إغلاق: Esc</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 h-screen sticky top-0 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
