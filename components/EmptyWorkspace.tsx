import React, { useState } from 'react';
import { FileUp, FileSpreadsheet, ShieldCheck, Clock, Layers } from 'lucide-react';

interface EmptyWorkspaceProps {
  onSelectFile: () => void;
  onDropFile: (file: File) => void;
  onLoadSample: () => void;
  isProcessing: boolean;
}

export const EmptyWorkspace: React.FC<EmptyWorkspaceProps> = ({
  onSelectFile,
  onDropFile,
  onLoadSample,
  isProcessing
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 sm:py-12 px-2">
      {/* Main Import Surface */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border bg-white dark:bg-[#0F172A] p-8 sm:p-12 transition-colors ${
          isDragging
            ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
            : 'border-slate-200 dark:border-white/[0.08]'
        }`}
      >
        <div className="max-w-xl mx-auto text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-xl bg-teal-600/10 dark:bg-teal-500/15 border border-teal-600/20 dark:border-teal-400/25 flex items-center justify-center text-teal-700 dark:text-teal-300">
            <FileSpreadsheet className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              استيراد سجل البصمات لبدء التدقيق
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              اسحب ملف Excel أو CSV وأفلته هنا، أو اختره من جهازك. تتم قراءة الورقة الأولى ومعالجة جميع النوبات محلياً داخل المتصفح.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={onSelectFile}
              disabled={isProcessing}
              className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap"
            >
              <FileUp className="w-4 h-4" />
              <span>{isProcessing ? 'جاري قراءة الملف...' : 'اختيار ملف Excel أو CSV'}</span>
            </button>

            <button
              onClick={onLoadSample}
              disabled={isProcessing}
              className="px-5 py-3 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap"
            >
              معاينة ببيانات محاكاة تجريبية
            </button>
          </div>
        </div>

        {/* Clean Structured Specifications Grid (No Nested Box Clutter) */}
        <div className="mt-10 pt-8 border-t border-slate-200/80 dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-6 text-right">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>التعرف على الأعمدة</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              يدعم تلقائياً: ACNo و ID و Name و Date و Time بالإضافة إلى المسميات العربية المكافئة.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>نظام 5 أو 3 بصمات</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              التبديل الفوري بين نظام 5 بصمات الاعتيادي ونظام 3 بصمات مع حفظ أوقات الفترات محلياً.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>النوبات السابقة والإعفاء</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              فصل بصمات الخروج التابعة لنوبة الشهر السابق وإعفاؤها تلقائياً من نواقص الشهر الجاري.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
