import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft } from 'lucide-react';
import { EmployeeSummary, PunchRuleMode, Rules } from '../types';
import { DEFAULT_3_PUNCH_RULES, DEFAULT_5_PUNCH_RULES } from '../constants';
import { processExcelData } from '../utils/attendanceProcessor';

interface SummaryViewProps {
  employees: EmployeeSummary[];
  onSelectEmployee: (id: string | number) => void;
}

export const SummaryView: React.FC<SummaryViewProps> = ({ employees, onSelectEmployee }) => {
  const priorityList = useMemo(
    () =>
      employees
        .filter(e => e.completionRate < 100)
        .sort((a, b) => a.completionRate - b.completionRate || b.missingShiftsCount - a.missingShiftsCount),
    [employees]
  );

  const compliantList = useMemo(
    () => employees.filter(e => e.completionRate === 100),
    [employees]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Priority Review Panel */}
      <section className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                قائمة أولوية المراجعة
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مرتبة تصاعدياً بدءاً من الموظفين الأقل اكتمالاً
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            {priorityList.length} موظف
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/[0.06] max-h-[460px] overflow-y-auto">
          {priorityList.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
              جميع الموظفين مكتملو النوبات بنسبة 100% وفق القاعدة النشطة.
            </div>
          ) : (
            priorityList.map((emp) => (
              <button
                key={String(emp.id)}
                onClick={() => onSelectEmployee(emp.id)}
                className="w-full px-5 py-3.5 text-right hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {emp.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                    #{emp.id} · {emp.missingShiftsCount} نوبة ناقصة · {emp.completedShiftsCount} مكتملة
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    {emp.completionRate}%
                  </span>
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      {/* Compliant Employees Panel */}
      <section className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08] overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                السجلات المكتملة بالكامل
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                الموظفون المستوفون لجميع بصمات نوباتهم بنسبة 100%
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {compliantList.length} موظف
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/[0.06] max-h-[460px] overflow-y-auto">
          {compliantList.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
              لا توجد سجلات مكتملة بنسبة 100% في هذا الملف وفق القاعدة الحالية.
            </div>
          ) : (
            compliantList.map((emp) => (
              <button
                key={String(emp.id)}
                onClick={() => onSelectEmployee(emp.id)}
                className="w-full px-5 py-3.5 text-right hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {emp.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                    #{emp.id} · {emp.fingerprintDaysCount} / {emp.totalPeriodDays} يوم · {emp.completedShiftsCount} نوبة مكتملة
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    100%
                  </span>
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

interface RulesCompareViewProps {
  rawDataset: any[];
  activeRules: Rules;
  onSwitchRuleMode: (mode: PunchRuleMode) => void;
}

export const RulesCompareView: React.FC<RulesCompareViewProps> = ({
  rawDataset,
  activeRules,
  onSwitchRuleMode
}) => {
  const comparison = useMemo(() => {
    const fiveRules = activeRules.PUNCH_MODE === '5_punches' ? activeRules : DEFAULT_5_PUNCH_RULES;
    const threeRules = activeRules.PUNCH_MODE === '3_punches' ? activeRules : DEFAULT_3_PUNCH_RULES;

    const fiveResult = processExcelData(rawDataset, fiveRules);
    const threeResult = processExcelData(rawDataset, threeRules);

    const calcMetrics = (list: EmployeeSummary[]) => {
      if (list.length === 0) return { rate: 0, completed: 0, missing: 0, reviewCount: 0 };
      const rate = Math.round(list.reduce((s, e) => s + e.completionRate, 0) / list.length);
      const completed = list.reduce((s, e) => s + e.completedShiftsCount, 0);
      const missing = list.reduce((s, e) => s + e.missingShiftsCount, 0);
      const reviewCount = list.filter(e => e.completionRate < 100).length;
      return { rate, completed, missing, reviewCount };
    };

    return {
      five: { rules: fiveRules, metrics: calcMetrics(fiveResult) },
      three: { rules: threeRules, metrics: calcMetrics(threeResult) }
    };
  }, [rawDataset, activeRules]);

  const cards: {
    mode: PunchRuleMode;
    title: string;
    subtitle: string;
    data: { rules: Rules; metrics: { rate: number; completed: number; missing: number; reviewCount: number } };
  }[] = [
    {
      mode: '5_punches',
      title: 'نظام خمس بصمات (الاعتيادي)',
      subtitle: 'دخول صباحي، وسطية، مسائية، ليلية، وبصمة خروج.',
      data: comparison.five
    },
    {
      mode: '3_punches',
      title: 'نظام ثلاث بصمات (الأمر المخفض)',
      subtitle: 'دخول صباحي، إثبات تواجد، وبصمة انصراف.',
      data: comparison.three
    }
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/[0.08] p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          مقارنة قواعد النوبات على الملف النشط
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          احتساب مباشر لنتائج الملف الحالي وفق كلا النظامين دون تغيير قواعد الاحتساب المعتمدة.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {cards.map(({ mode, title, subtitle, data }) => {
            const isActive = activeRules.PUNCH_MODE === mode;
            return (
              <div
                key={mode}
                className={`rounded-xl border p-5 flex flex-col justify-between transition-colors ${
                  isActive
                    ? 'border-teal-600 dark:border-teal-400 bg-teal-50/40 dark:bg-teal-950/20'
                    : 'border-slate-200 dark:border-white/[0.08] bg-slate-50/50 dark:bg-[#0B1120]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
                    {isActive && (
                      <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                        النظام النشط
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{subtitle}</p>

                  {/* Live Calculated Metrics Comparison */}
                  <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-white/[0.07] grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">متوسط الالتزام</div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                        {data.metrics.rate}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">حالات المراجعة</div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                        {data.metrics.reviewCount} موظف
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">النوبات المكتملة</div>
                      <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                        {data.metrics.completed}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">النوبات الناقصة</div>
                      <div className="text-sm font-semibold text-amber-700 dark:text-amber-400 font-mono tabular-nums">
                        {data.metrics.missing}
                      </div>
                    </div>
                  </div>

                  {/* Periods Schedule */}
                  <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-white/[0.07] space-y-1.5">
                    {Object.entries(data.rules.TIME_PERIODS).map(([pName, tRange]) => (
                      <div key={pName} className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-600 dark:text-slate-400">{pName}</span>
                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {tRange.start} – {tRange.end}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => onSwitchRuleMode(mode)}
                  disabled={isActive}
                  className={`mt-5 w-full py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400 cursor-default'
                      : 'bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950'
                  }`}
                >
                  {isActive ? 'مُفعّل حالياً' : `اعتماد ${title}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
