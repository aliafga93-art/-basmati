import React from 'react';
import { X, Calendar, Clock, AlertTriangle, Printer, CheckCircle2, Info } from 'lucide-react';
import { EmployeeSummary } from '../types';

interface EmployeeDetailDrawerProps {
  employee: EmployeeSummary | null;
  onClose: () => void;
  onPrint: () => void;
}

export const EmployeeDetailDrawer: React.FC<EmployeeDetailDrawerProps> = ({
  employee,
  onClose,
  onPrint
}) => {
  if (!employee) return null;

  const currentShifts = employee.shifts.filter(s => !s.is_previous_shift);
  const exemptShifts = employee.shifts.filter(s => s.is_previous_shift);

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Independent Slide-Over Panel */}
      <div
        className="relative w-full max-w-xl h-full bg-white dark:bg-[#0B1120] border-r border-slate-200 dark:border-white/[0.08] flex flex-col shadow-2xl z-10"
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-drawer-title"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-white/[0.08] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 id="employee-drawer-title" className="text-lg font-bold text-slate-900 dark:text-white truncate">
                {employee.name}
              </h2>
              <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                #{employee.id}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              تفاصيل النوبات والبصمات المسجلة والنواقص ذات الصلة
              {employee.auditedMonthLabel ? ` · ${employee.auditedMonthLabel}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
            title="إغلاق (Esc)"
            aria-label="إغلاق تفاصيل الموظف"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Metrics Row (Flat Hairline Grid) */}
        <div className="grid grid-cols-4 border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070B14]/60 divide-x divide-x-reverse divide-slate-200/80 dark:divide-white/[0.07] text-center">
          <div className="py-3 px-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">الالتزام</div>
            <div className="text-base font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {employee.completionRate}%
            </div>
          </div>
          <div className="py-3 px-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">أيام البصمة</div>
            <div className="text-base font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {employee.fingerprintDaysCount} / {employee.totalPeriodDays}
            </div>
          </div>
          <div className="py-3 px-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">مكتملة</div>
            <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
              {employee.completedShiftsCount}
            </div>
          </div>
          <div className="py-3 px-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">ناقصة</div>
            <div
              className={`text-base font-bold tabular-nums mt-0.5 ${
                employee.missingShiftsCount > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {employee.missingShiftsCount}
            </div>
          </div>
        </div>

        {/* Chronological Shifts List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold">
              نوبات الشهر المدقق: {currentShifts.length}
            </span>
            {exemptShifts.length > 0 && (
              <span className="font-medium text-teal-700 dark:text-teal-300">
                نوبات سابقة معفاة: {exemptShifts.length}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {employee.shifts.map((shift, idx) => {
              const isExempt = Boolean(shift.is_previous_shift);
              const isComplete = shift.status === 'مكتملة';

              return (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border transition-colors ${
                    isExempt
                      ? 'bg-teal-50/60 dark:bg-teal-950/25 border-teal-200 dark:border-teal-500/30'
                      : isComplete
                      ? 'bg-white dark:bg-[#101829] border-slate-200/90 dark:border-white/[0.08]'
                      : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-500/30'
                  }`}
                >
                  {/* Shift Top Row */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/60 dark:border-white/[0.06]">
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white font-mono">
                        {shift.shift_date}
                      </span>
                    </div>

                    {isExempt ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 dark:text-teal-300 whitespace-nowrap">
                        <Info className="w-3.5 h-3.5" />
                        <span>معفاة من نواقص الشهر الجاري</span>
                      </span>
                    ) : isComplete ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>مكتملة</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>ناقصة</span>
                      </span>
                    )}
                  </div>

                  {/* Separate Actual Exit Date for Previous Month Shifts */}
                  {isExempt && shift.exit_date_str && (
                    <div className="mt-2.5 flex items-center justify-between text-xs text-teal-900 dark:text-teal-200 bg-teal-100/60 dark:bg-teal-900/25 px-3 py-1.5 rounded-lg">
                      <span>تاريخ تسجيل الخروج الفعلي:</span>
                      <span className="font-mono font-bold tabular-nums">{shift.exit_date_str}</span>
                    </div>
                  )}

                  {/* Punches List */}
                  <div className="mt-3">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                      البصمات المسجلة ({shift.punches_details.length}):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {shift.punches_details.map((p, pIdx) => (
                        <div
                          key={pIdx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#070B14] border border-slate-200/80 dark:border-white/[0.08] text-xs font-mono tabular-nums"
                        >
                          <Clock className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                          <span className="text-slate-600 dark:text-slate-400 font-sans text-[11px]">
                            {p.period}:
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">{p.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Missing Periods */}
                  {!isExempt && shift.missing_periods && shift.missing_periods.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-amber-200/70 dark:border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>النواقص: {shift.missing_periods.join(' ، ')}</span>
                    </div>
                  )}

                  {/* Exemption Explanation */}
                  {isExempt && (
                    <div className="mt-2.5 text-[11px] text-teal-800 dark:text-teal-300/90 leading-relaxed">
                      بصمة تابعة لنوبة بدأت في الشهر السابق؛ معفاة من نواقص الشهر الجاري ولا تُحتسب ضمن نوبات الشهر.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#070B14]/70 flex items-center justify-between gap-3">
          <button
            onClick={onPrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة التقرير</span>
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
