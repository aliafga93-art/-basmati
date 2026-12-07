import React, { useState, useMemo, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  FileUp,
  Search,
  Printer,
  ChevronRight,
  ChevronLeft,
  ArrowUpDown,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  FileDown,
  Menu,
  X,
  List,
  LayoutGrid,
  Loader2,
  Info
} from 'lucide-react';

import { EmployeeSummary, Rules, PunchRuleMode, ImportedDataset } from './types';
import { DEFAULT_3_PUNCH_RULES, DEFAULT_5_PUNCH_RULES } from './constants';
import { processExcelData, validateAttendanceData } from './utils/attendanceProcessor';
import { exportFullAuditToExcel } from './utils/exportUtils';
import { SAMPLE_RAW_ROWS } from './utils/demoData';

import { Sidebar, ActiveTab } from './components/Sidebar';
import { EmptyWorkspace } from './components/EmptyWorkspace';
import { EmployeeDetailDrawer } from './components/EmployeeDetailDrawer';
import { RulesSettingsModal } from './components/RulesSettingsModal';
import { SummaryView, RulesCompareView } from './components/SummaryAndCompareViews';

export function App() {
  // Theme state with safe localStorage persistence
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('basmati_theme');
      return saved !== null ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem('basmati_theme', isDarkMode ? 'dark' : 'light');
    } catch {
      setErrorMessage('تعذر حفظ تفضيل المظهر في المتصفح بسبب قيود التخزين المحلي.');
    }
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [isDarkMode]);

  // Shift Rules state with safe localStorage persistence (Default: 5 punches)
  const [rules, setRules] = useState<Rules>(() => {
    try {
      const saved = localStorage.getItem('basmati_rules');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      return DEFAULT_5_PUNCH_RULES;
    }
    return DEFAULT_5_PUNCH_RULES;
  });

  // Isolated datasets list so each imported file remains independent
  const [datasets, setDatasets] = useState<ImportedDataset[]>([]);
  const [activeDatasetId, setActiveDatasetId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Navigation & View state
  const [activeTab, setActiveTab] = useState<ActiveTab>('matrix');
  const [matrixViewMode, setMatrixViewMode] = useState<'table' | 'cards'>('table');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  // Search, Filters & Sorting
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'complete' | 'deficient' | 'previous_shift'>('all');
  const [sortField, setSortField] = useState<'id' | 'name' | 'rate' | 'days' | 'missing'>('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(12);

  // Independent Inspector Drawer & Settings Modal
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | number | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Refs for keyboard shortcuts and file upload
  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcuts: Ctrl+K to focus search, Esc to close panels
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setSelectedEmployeeId(null);
        setIsSettingsOpen(false);
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const persistRules = (newRules: Rules): { ok: boolean; error?: string } => {
    setRules(newRules);
    try {
      localStorage.setItem('basmati_rules', JSON.stringify(newRules));
      return { ok: true };
    } catch {
      const msg = 'تم تطبيق التعديل مؤقتاً، ولكن تعذر حفظ الإعدادات في المتصفح.';
      setErrorMessage(msg);
      return { ok: false, error: msg };
    }
  };

  const switchRuleMode = (mode: PunchRuleMode) => {
    const base = mode === '3_punches' ? DEFAULT_3_PUNCH_RULES : DEFAULT_5_PUNCH_RULES;
    persistRules(base);
  };

  // Active Dataset
  const activeDataset = useMemo(
    () => datasets.find(d => d.id === activeDatasetId) || null,
    [datasets, activeDatasetId]
  );

  // Processed Employees for the active dataset ONLY
  const employees: EmployeeSummary[] = useMemo(() => {
    if (!activeDataset || !activeDataset.rawRows.length) return [];
    return processExcelData(activeDataset.rawRows, rules);
  }, [activeDataset, rules]);

  // Overall KPIs
  const stats = useMemo(() => {
    if (employees.length === 0) {
      return {
        totalEmployees: 0,
        overallRate: 0,
        completedShifts: 0,
        missingShifts: 0,
        reviewNeededCount: 0,
        previousExemptCount: 0
      };
    }
    const totalEmployees = employees.length;
    const totalRate = employees.reduce((acc, curr) => acc + curr.completionRate, 0);
    const overallRate = Math.round(totalRate / totalEmployees);
    const completedShifts = employees.reduce((acc, curr) => acc + curr.completedShiftsCount, 0);
    const missingShifts = employees.reduce((acc, curr) => acc + curr.missingShiftsCount, 0);
    const reviewNeededCount = employees.filter(e => e.completionRate < 100).length;
    const previousExemptCount = employees.filter(e => e.shifts.some(s => s.is_previous_shift)).length;

    return {
      totalEmployees,
      overallRate,
      completedShifts,
      missingShifts,
      reviewNeededCount,
      previousExemptCount
    };
  }, [employees]);

  const selectedEmployee = useMemo(() => {
    if (!selectedEmployeeId) return null;
    return employees.find(e => String(e.id) === String(selectedEmployeeId)) || null;
  }, [employees, selectedEmployeeId]);

  // Filtered and Sorted Employees
  const filteredEmployees = useMemo(() => {
    let list = [...employees];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        e => String(e.id).toLowerCase().includes(q) || e.name.toLowerCase().includes(q)
      );
    }

    if (statusFilter === 'complete') {
      list = list.filter(e => e.completionRate === 100);
    } else if (statusFilter === 'deficient') {
      list = list.filter(e => e.missingShiftsCount > 0);
    } else if (statusFilter === 'previous_shift') {
      list = list.filter(e => e.shifts.some(s => s.is_previous_shift));
    }

    list.sort((a, b) => {
      let comp = 0;
      if (sortField === 'id') {
        const numA = parseInt(String(a.id).replace(/\D/g, ''), 10) || 0;
        const numB = parseInt(String(b.id).replace(/\D/g, ''), 10) || 0;
        comp = numA - numB || String(a.id).localeCompare(String(b.id));
      } else if (sortField === 'name') {
        comp = a.name.localeCompare(b.name, 'ar');
      } else if (sortField === 'rate') {
        comp = a.completionRate - b.completionRate;
      } else if (sortField === 'days') {
        comp = a.fingerprintDaysCount - b.fingerprintDaysCount;
      } else if (sortField === 'missing') {
        comp = a.missingShiftsCount - b.missingShiftsCount;
      }
      return sortDirection === 'asc' ? comp : -comp;
    });

    return list;
  }, [employees, searchQuery, statusFilter, sortField, sortDirection]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEmployees.length / (pageSize >= 1000 ? Math.max(1, filteredEmployees.length) : pageSize))
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedEmployees = useMemo(() => {
    if (pageSize >= 1000) return filteredEmployees;
    const start = (safePage - 1) * pageSize;
    return filteredEmployees.slice(start, start + pageSize);
  }, [filteredEmployees, safePage, pageSize]);

  // File Upload (Excel First Sheet & CSV) with strict per-file isolation & honest errors
  const handleFileUpload = (file: File) => {
    setErrorMessage('');
    const lowerName = file.name.toLowerCase();
    const isCsv = lowerName.endsWith('.csv');
    const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');

    if (!isCsv && !isExcel) {
      setErrorMessage('صيغة الملف غير مدعومة. يرجى اختيار ملف بصيغة Excel (.xlsx / .xls) أو CSV (.csv).');
      return;
    }

    setIsProcessing(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) {
          throw new Error('تعذر قراءة محتوى الملف.');
        }

        const workbook = isCsv
          ? XLSX.read(data as string, { type: 'string' })
          : XLSX.read(data as ArrayBuffer, { type: 'array' });

        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('ملف البيانات لا يحتوي على أي ورقة عمل.');
        }

        // Always read the FIRST sheet
        const firstSheetName = workbook.SheetNames[0];
        const jsonRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName]);

        const validationError = validateAttendanceData(jsonRows);
        if (validationError) {
          throw new Error(validationError);
        }

        const parsedEmployees = processExcelData(jsonRows, rules);
        if (parsedEmployees.length === 0) {
          throw new Error('لم يتم العثور على بصمات ذات تاريخ ووقت صالحين داخل الملف.');
        }

        const newDataset: ImportedDataset = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fileName: file.name,
          importedAt: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
          rawRows: jsonRows,
          isSample: false
        };

        setDatasets(prev => [newDataset, ...prev]);
        setActiveDatasetId(newDataset.id);
        setSelectedEmployeeId(null);
        setSearchQuery('');
        setStatusFilter('all');
        setCurrentPage(1);
        setActiveTab('matrix');
      } catch (err: any) {
        setErrorMessage(err?.message || 'حدث خطأ أثناء تحليل الملف. تأكد من سلامة الأعمدة والتواريخ.');
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.onerror = () => {
      setErrorMessage('تعذر قراءة الملف من جهازك المحلي.');
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };

    if (isCsv) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  // Load clearly-labeled simulation data as an isolated dataset
  const loadSampleData = () => {
    setErrorMessage('');
    const existingSample = datasets.find(d => d.isSample);
    if (existingSample) {
      setActiveDatasetId(existingSample.id);
      setActiveTab('matrix');
      return;
    }
    const sampleDataset: ImportedDataset = {
      id: `sample-${Date.now()}`,
      fileName: 'عينة_محاكاة_تجريبية.xlsx',
      importedAt: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
      rawRows: SAMPLE_RAW_ROWS,
      isSample: true
    };
    setDatasets(prev => [sampleDataset, ...prev]);
    setActiveDatasetId(sampleDataset.id);
    setSelectedEmployeeId(null);
    setCurrentPage(1);
    setActiveTab('matrix');
  };

  const handleSelectDataset = (id: string) => {
    setActiveDatasetId(id);
    setSelectedEmployeeId(null);
    setCurrentPage(1);
  };

  const handleRemoveDataset = (id: string) => {
    setDatasets(prev => {
      const remaining = prev.filter(d => d.id !== id);
      if (activeDatasetId === id) {
        setActiveDatasetId(remaining.length > 0 ? remaining[0].id : null);
        setSelectedEmployeeId(null);
        setCurrentPage(1);
      }
      return remaining;
    });
  };

  const handleExportExcel = () => {
    if (employees.length === 0) return;
    try {
      exportFullAuditToExcel(employees, rules, activeDataset?.fileName || 'بيانات_البصمة');
    } catch {
      setErrorMessage('تعذر إنشاء وتنزيل ملف Excel. يرجى المحاولة مرة أخرى.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const toggleSort = (field: 'id' | 'name' | 'rate' | 'days' | 'missing') => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const tabTitles: Record<ActiveTab, string> = {
    matrix: 'مصفوفة التدقيق',
    summary: 'لوحة الملخص والأولوية',
    deficiencies: 'سجل النواقص',
    rules_compare: 'مقارنة قواعد النوبات'
  };

  const deficientShiftsRows = useMemo(
    () =>
      employees.flatMap(emp =>
        emp.shifts
          .filter(s => s.status === 'ناقصة' && !s.is_previous_shift)
          .map(shift => ({ emp, shift }))
      ),
    [employees]
  );

  return (
    <div className="min-h-screen flex bg-[#F3F5F9] dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".xlsx,.xls,.csv"
        onChange={(e) => e.target.files && e.target.files[0] && handleFileUpload(e.target.files[0])}
        className="hidden"
      />

      {/* Persistent Desktop Sidebar / Mobile Drawer */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        datasets={datasets}
        activeDatasetId={activeDatasetId}
        onSelectDataset={handleSelectDataset}
        onRemoveDataset={handleRemoveDataset}
        onTriggerUpload={() => fileInputRef.current?.click()}
        ruleMode={rules.PUNCH_MODE}
        onSwitchRuleMode={switchRuleMode}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode(prev => !prev)}
        hasActiveData={employees.length > 0}
        reviewNeededCount={stats.reviewNeededCount}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 -mr-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              aria-label="فتح القائمة الجانبية"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white truncate">
                <span>{employees.length > 0 ? tabTitles[activeTab] : 'مساحة التدقيق'}</span>
              </div>
              {activeDataset ? (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[180px] sm:max-w-xs">
                    {activeDataset.fileName}
                  </span>
                  {employees[0]?.auditedMonthLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{employees[0].auditedMonthLabel}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{rules.PUNCH_MODE === '3_punches' ? 'نظام 3 بصمات' : 'نظام 5 بصمات'}</span>
                  {activeDataset.isSample && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 dark:text-amber-400 font-medium">بيانات محاكاة تجريبية</span>
                    </>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  لا يوجد مصدر بيانات نشط
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FileUp className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span className="hidden sm:inline">استيراد ملف</span>
            </button>

            {employees.length > 0 && (
              <>
                <button
                  onClick={handlePrint}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
                  title="طباعة التقرير"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة</span>
                </button>

                <button
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                  title="تصدير كامل النتائج بصيغة Excel"
                >
                  <FileDown className="w-4 h-4" />
                  <span>تصدير Excel</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* Mobile Quick Navigation Strip */}
        {employees.length > 0 && (
          <div className="lg:hidden px-4 py-2 bg-white dark:bg-[#0B1120] border-b border-slate-200/80 dark:border-white/[0.08] flex items-center gap-1.5 overflow-x-auto no-print">
            {(
              [
                { id: 'matrix', label: 'مصفوفة التدقيق' },
                { id: 'summary', label: 'لوحة الملخص' },
                { id: 'deficiencies', label: `النواقص (${stats.reviewNeededCount})` },
                { id: 'rules_compare', label: 'مقارنة القواعد' }
              ] as { id: ActiveTab; label: string }[]
            ).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-teal-600/10 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Main Scrollable Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto space-y-5">
          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="font-medium">{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage('')}
                className="p-1 rounded-md text-rose-500 hover:text-rose-800 dark:hover:text-white"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Processing Loading Indicator */}
          {isProcessing && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-700 dark:text-slate-200">
              <Loader2 className="w-4 h-4 text-teal-600 dark:text-teal-400 animate-spin" />
              <span>جاري قراءة الورقة الأولى وتدقيق البصمات...</span>
            </div>
          )}

          {/* Sample Data Notice */}
          {activeDataset?.isSample && employees.length > 0 && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/90 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs no-print">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>أنت تستعرض حالياً بيانات محاكاة تجريبية للتوضيح وليست سجلاً حقيقياً.</span>
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="font-semibold text-amber-900 dark:text-amber-300 hover:underline whitespace-nowrap"
              >
                استيراد ملف حقيقي
              </button>
            </div>
          )}

          {/* EMPTY STATE vs ACTIVE WORKSPACE */}
          {employees.length === 0 ? (
            <EmptyWorkspace
              onSelectFile={() => fileInputRef.current?.click()}
              onDropFile={handleFileUpload}
              onLoadSample={loadSampleData}
              isProcessing={isProcessing}
            />
          ) : (
            <>
              {/* Clean 4-Column KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08]">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    عدد الموظفين
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {stats.totalEmployees}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      فترة {employees[0]?.totalPeriodDays || 0} يوماً
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08]">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    نسبة الالتزام
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {stats.overallRate}%
                    </span>
                    <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                      {stats.overallRate >= 85 ? 'مرتفع' : 'تحت المراجعة'}
                    </span>
                  </div>
                  <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
                      style={{ width: `${stats.overallRate}%` }}
                    />
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08]">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    النوبات المكتملة
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {stats.completedShifts}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      من {stats.completedShifts + stats.missingShifts} نوبة
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08]">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    حالات المراجعة
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span
                      className={`text-2xl sm:text-3xl font-bold tabular-nums ${
                        stats.reviewNeededCount > 0
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {stats.reviewNeededCount}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {stats.missingShifts} نوبة ناقصة
                    </span>
                  </div>
                </div>
              </div>

              {/* TAB 1: AUDIT MATRIX */}
              {activeTab === 'matrix' && (
                <section className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08] overflow-hidden">
                  {/* Matrix Toolbar */}
                  <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-3 no-print">
                    {/* Search + Filter Group */}
                    <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
                      <div className="relative w-full sm:w-72">
                        <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                          }}
                          placeholder="بحث بالاسم أو الرقم..."
                          aria-label="بحث برقم أو اسم الموظف"
                          className="w-full pr-9 pl-14 py-2 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                        />
                        <kbd className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] px-1.5 py-0.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F172A] text-slate-400 font-mono">
                          Ctrl+K
                        </kbd>
                      </div>

                      {/* Segmented Filter Tabs */}
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200/80 dark:border-white/[0.06] overflow-x-auto max-w-full">
                        {(
                          [
                            { id: 'all', label: `الكل (${employees.length})` },
                            { id: 'complete', label: `مكتملة (${employees.filter(e => e.completionRate === 100).length})` },
                            { id: 'deficient', label: `بها نواقص (${employees.filter(e => e.missingShiftsCount > 0).length})` },
                            { id: 'previous_shift', label: `نوبات سابقة معفاة (${stats.previousExemptCount})` }
                          ] as { id: typeof statusFilter; label: string }[]
                        ).map(opt => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setStatusFilter(opt.id);
                              setCurrentPage(1);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                              statusFilter === opt.id
                                ? 'bg-white dark:bg-[#162033] text-slate-900 dark:text-white font-semibold shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Page size & Display toggle */}
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                        aria-label="عدد السجلات في الصفحة"
                        className="bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs rounded-xl px-2.5 py-2 focus:outline-none focus:border-teal-600"
                      >
                        <option value={12}>12 صفاً</option>
                        <option value={24}>24 صفاً</option>
                        <option value={48}>48 صفاً</option>
                        <option value={1000}>الكل</option>
                      </select>

                      <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200/80 dark:border-white/[0.06]">
                        <button
                          onClick={() => setMatrixViewMode('table')}
                          className={`p-1.5 rounded-lg transition-colors ${
                            matrixViewMode === 'table'
                              ? 'bg-white dark:bg-[#162033] text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                          title="عرض الجدول"
                          aria-label="عرض الجدول"
                        >
                          <List className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setMatrixViewMode('cards')}
                          className={`p-1.5 rounded-lg transition-colors ${
                            matrixViewMode === 'cards'
                              ? 'bg-white dark:bg-[#162033] text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                          title="عرض البطاقات"
                          aria-label="عرض البطاقات"
                        >
                          <LayoutGrid className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Matrix Table or Cards */}
                  {matrixViewMode === 'table' ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead>
                          <tr className="border-b border-slate-200/80 dark:border-white/[0.07] bg-slate-50/80 dark:bg-[#0B1120] text-slate-600 dark:text-slate-400 text-[11px] font-semibold">
                            <th className="py-3 px-4">
                              <button
                                onClick={() => toggleSort('id')}
                                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                              >
                                <span>الرقم</span>
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-4">
                              <button
                                onClick={() => toggleSort('name')}
                                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                              >
                                <span>اسم الموظف</span>
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-4">
                              <button
                                onClick={() => toggleSort('days')}
                                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                              >
                                <span>أيام البصمات</span>
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-4">النوبات (مكتملة / ناقصة)</th>
                            <th className="py-3 px-4">
                              <button
                                onClick={() => toggleSort('rate')}
                                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                              >
                                <span>الالتزام</span>
                                <ArrowUpDown className="w-3 h-3" />
                              </button>
                            </th>
                            <th className="py-3 px-4">الحالة</th>
                            <th className="py-3 px-4 text-center no-print">التفاصيل</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                          {paginatedEmployees.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                                لا توجد سجلات تطابق البحث أو التصفية الحالية.
                              </td>
                            </tr>
                          ) : (
                            paginatedEmployees.map((emp) => {
                              const hasPreviousExit = emp.shifts.some(s => s.is_previous_shift);
                              return (
                                <tr
                                  key={String(emp.id)}
                                  onClick={() => setSelectedEmployeeId(emp.id)}
                                  className="hover:bg-slate-50/90 dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
                                >
                                  <td className="py-3 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                                    #{emp.id}
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="font-semibold text-slate-900 dark:text-white">
                                      {emp.name}
                                    </div>
                                    {hasPreviousExit && (
                                      <div className="text-[11px] text-teal-700 dark:text-teal-400 mt-0.5">
                                        يتضمن بصمة خروج لنوبة سابقة (معفاة)
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 tabular-nums font-mono">
                                    <span className="font-semibold text-slate-900 dark:text-white">
                                      {emp.fingerprintDaysCount}
                                    </span>
                                    <span className="text-slate-400"> / {emp.totalPeriodDays}</span>
                                  </td>
                                  <td className="py-3 px-4 tabular-nums">
                                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                      {emp.completedShiftsCount} مكتملة
                                    </span>
                                    <span className="text-slate-400 mx-1.5">·</span>
                                    <span
                                      className={
                                        emp.missingShiftsCount > 0
                                          ? 'font-semibold text-amber-700 dark:text-amber-400'
                                          : 'text-slate-500 dark:text-slate-400'
                                      }
                                    >
                                      {emp.missingShiftsCount} ناقصة
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                                        <div
                                          className={`h-full rounded-full ${
                                            emp.completionRate === 100
                                              ? 'bg-emerald-600 dark:bg-emerald-400'
                                              : emp.completionRate >= 70
                                              ? 'bg-amber-500'
                                              : 'bg-rose-600'
                                          }`}
                                          style={{ width: `${emp.completionRate}%` }}
                                        />
                                      </div>
                                      <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                                        {emp.completionRate}%
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    {emp.completionRate === 100 ? (
                                      <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                        <span>مكتمل</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-semibold">
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                        <span>مراجعة ({emp.missingShiftsCount})</span>
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-center no-print">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedEmployeeId(emp.id);
                                      }}
                                      className="text-teal-700 dark:text-teal-400 hover:underline font-semibold"
                                    >
                                      عرض
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    /* Responsive Card Grid */
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {paginatedEmployees.length === 0 ? (
                        <div className="col-span-full py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                          لا توجد سجلات تطابق البحث أو التصفية الحالية.
                        </div>
                      ) : (
                        paginatedEmployees.map((emp) => {
                          const hasPreviousExit = emp.shifts.some(s => s.is_previous_shift);
                          return (
                            <button
                              key={String(emp.id)}
                              onClick={() => setSelectedEmployeeId(emp.id)}
                              className="p-4 rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/50 dark:bg-[#0B1120] hover:border-teal-600/50 dark:hover:border-teal-400/50 text-right transition-colors flex flex-col justify-between gap-3"
                            >
                              <div className="flex items-start justify-between gap-2 w-full">
                                <div className="min-w-0">
                                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                    {emp.name}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                    #{emp.id} · {emp.fingerprintDaysCount}/{emp.totalPeriodDays} يوم
                                  </div>
                                </div>
                                <span
                                  className={`text-sm font-bold font-mono tabular-nums shrink-0 ${
                                    emp.completionRate === 100
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-amber-700 dark:text-amber-400'
                                  }`}
                                >
                                  {emp.completionRate}%
                                </span>
                              </div>

                              <div className="pt-2.5 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between w-full text-xs">
                                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                  {emp.completedShiftsCount} مكتملة
                                </span>
                                <span
                                  className={
                                    emp.missingShiftsCount > 0
                                      ? 'text-amber-700 dark:text-amber-400 font-medium'
                                      : 'text-slate-500 dark:text-slate-400'
                                  }
                                >
                                  {emp.missingShiftsCount} ناقصة
                                </span>
                              </div>

                              {hasPreviousExit && (
                                <div className="text-[11px] text-teal-700 dark:text-teal-400">
                                  يشمل بصمة خروج لنوبة سابقة (معفاة)
                                </div>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Pagination Footer */}
                  <div className="px-4 py-3 border-t border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#0B1120] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 no-print">
                    <div>
                      عرض <span className="font-bold text-slate-900 dark:text-white tabular-nums">{paginatedEmployees.length}</span> من{' '}
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">{filteredEmployees.length}</span> موظفاً
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={safePage === 1}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#162033] text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-white/[0.08]"
                        aria-label="الصفحة السابقة"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200 px-2">
                        {safePage} / {totalPages}
                      </span>
                      <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={safePage === totalPages}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#162033] text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-white/[0.08]"
                        aria-label="الصفحة التالية"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 2: SUMMARY VIEW */}
              {activeTab === 'summary' && (
                <SummaryView
                  employees={employees}
                  onSelectEmployee={(id) => setSelectedEmployeeId(id)}
                />
              )}

              {/* TAB 3: DEFICIENCIES LOG */}
              {activeTab === 'deficiencies' && (
                <section className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08] overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        سجل النواقص للنوبات المدققة
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        يستثني تلقائياً بصمات الخروج التابعة للنوبات السابقة المعفاة.
                      </p>
                    </div>
                    <button
                      onClick={handleExportExcel}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>تصدير Excel الكامل</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/80 dark:border-white/[0.07] bg-slate-50/80 dark:bg-[#0B1120] text-slate-600 dark:text-slate-400 text-[11px] font-semibold">
                          <th className="py-3 px-4">الرقم</th>
                          <th className="py-3 px-4">اسم الموظف</th>
                          <th className="py-3 px-4">تاريخ النوبة</th>
                          <th className="py-3 px-4">البصمات الناقصة</th>
                          <th className="py-3 px-4">البصمات المسجلة</th>
                          <th className="py-3 px-4 text-center no-print">التفاصيل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                        {deficientShiftsRows.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-slate-500 dark:text-slate-400">
                              لا توجد نوبات ناقصة مسجلة في هذا الملف.
                            </td>
                          </tr>
                        ) : (
                          deficientShiftsRows.map(({ emp, shift }, idx) => (
                            <tr
                              key={`${emp.id}-${shift.shift_date}-${idx}`}
                              onClick={() => setSelectedEmployeeId(emp.id)}
                              className="hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
                            >
                              <td className="py-3 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                                #{emp.id}
                              </td>
                              <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                                {emp.name}
                              </td>
                              <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {shift.shift_date}
                              </td>
                              <td className="py-3 px-4 font-semibold text-amber-700 dark:text-amber-400">
                                {(shift.missing_periods || []).join(' ، ') || 'غير محدد'}
                              </td>
                              <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                {shift.punches_details.map(p => `${p.period} (${p.time})`).join(' · ') || 'لا توجد'}
                              </td>
                              <td className="py-3 px-4 text-center no-print">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEmployeeId(emp.id);
                                  }}
                                  className="text-teal-700 dark:text-teal-400 hover:underline font-semibold"
                                >
                                  معاينة
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* TAB 4: RULES COMPARISON */}
              {activeTab === 'rules_compare' && activeDataset && (
                <RulesCompareView
                  rawDataset={activeDataset.rawRows}
                  activeRules={rules}
                  onSwitchRuleMode={switchRuleMode}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Independent Employee Inspector Slide-Over */}
      <EmployeeDetailDrawer
        employee={selectedEmployee}
        onClose={() => setSelectedEmployeeId(null)}
        onPrint={handlePrint}
      />

      {/* Shift Time Periods Settings Modal */}
      <RulesSettingsModal
        isOpen={isSettingsOpen}
        rules={rules}
        onSaveRules={persistRules}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
