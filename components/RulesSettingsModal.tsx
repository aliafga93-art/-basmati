import React, { useState, useEffect } from 'react';
import { X, Clock, RotateCcw, AlertCircle } from 'lucide-react';
import { Rules, TimePeriod } from '../types';
import { DEFAULT_3_PUNCH_RULES, DEFAULT_5_PUNCH_RULES } from '../constants';

interface RulesSettingsModalProps {
  isOpen: boolean;
  rules: Rules;
  onSaveRules: (newRules: Rules) => { ok: boolean; error?: string };
  onClose: () => void;
}

export const RulesSettingsModal: React.FC<RulesSettingsModalProps> = ({
  isOpen,
  rules,
  onSaveRules,
  onClose
}) => {
  const [draftPeriods, setDraftPeriods] = useState(rules.TIME_PERIODS);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraftPeriods(rules.TIME_PERIODS);
      setSaveError('');
    }
  }, [isOpen, rules]);

  if (!isOpen) return null;

  const handleSave = () => {
    setSaveError('');
    const result = onSaveRules({
      ...rules,
      TIME_PERIODS: draftPeriods
    });
    if (!result.ok) {
      setSaveError(result.error || 'تعذر حفظ الإعدادات محلياً في المتصفح.');
      return;
    }
    onClose();
  };

  const handleReset = () => {
    setSaveError('');
    const defaults = rules.PUNCH_MODE === '3_punches' ? DEFAULT_3_PUNCH_RULES : DEFAULT_5_PUNCH_RULES;
    setDraftPeriods(defaults.TIME_PERIODS);
    const result = onSaveRules(defaults);
    if (!result.ok) {
      setSaveError(result.error || 'تعذر استعادة وحفظ الأوقات الافتراضية في المتصفح.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/[0.08] shadow-2xl z-10 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h2 id="settings-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
              إعدادات أوقات فترات النوبة ({rules.PUNCH_MODE === '3_punches' ? 'نظام 3 بصمات' : 'نظام 5 بصمات'})
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            aria-label="إغلاق الإعدادات"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            عدّل بداية ونهاية كل فترة زمنية، ثم اضغط حفظ لإعادة احتساب النوبات والنسب تلقائياً وحفظ الإعدادات في المتصفح.
          </p>

          {saveError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] rounded-xl overflow-hidden">
            {(Object.entries(draftPeriods) as [string, TimePeriod][]).map(([periodName, config]) => (
              <div
                key={periodName}
                className="px-4 py-3 bg-slate-50/50 dark:bg-[#0B1120] flex flex-wrap items-center justify-between gap-3"
              >
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {periodName}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="time"
                    value={config.start}
                    onChange={(e) =>
                      setDraftPeriods({
                        ...draftPeriods,
                        [periodName]: { ...config, start: e.target.value }
                      })
                    }
                    className="bg-white dark:bg-[#162033] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-teal-500"
                    aria-label={`بداية ${periodName}`}
                  />
                  <span className="text-slate-500 dark:text-slate-400">إلى</span>
                  <input
                    type="time"
                    value={config.end}
                    onChange={(e) =>
                      setDraftPeriods({
                        ...draftPeriods,
                        [periodName]: { ...config, end: e.target.value }
                      })
                    }
                    className="bg-white dark:bg-[#162033] border border-slate-300 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-teal-500"
                    aria-label={`نهاية ${periodName}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#070B14]/60 flex items-center justify-between gap-3">
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الافتراضي</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
            >
              إلغاء
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors"
            >
              حفظ وإعادة المعالجة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
