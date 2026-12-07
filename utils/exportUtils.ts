import * as XLSX from 'xlsx';
import { EmployeeSummary, Rules } from '../types';

export const exportFullAuditToExcel = (
  employees: EmployeeSummary[],
  rules: Rules,
  sourceFileName: string = 'ملف البصمات'
) => {
  const wb = XLSX.utils.book_new();

  // 1. ورقة ملخص التدقيق (Audit Summary)
  const summaryRows = [
    ['تقرير تدقيق الحضور والنوبات - تطبيق بصمتي'],
    ['اسم ملف البيانات النشط:', sourceFileName],
    ['نظام احتساب البصمات:', rules.PUNCH_MODE === '3_punches' ? 'نظام ثلاث بصمات (أمر مخفض)' : 'نظام خمس بصمات (الاعتيادي)'],
    ['تاريخ استخراج التقرير:', new Date().toLocaleString('ar-SA')],
    ['إجمالي عدد الموظفين:', employees.length],
    ['إجمالي النوبات المكتملة:', employees.reduce((sum, e) => sum + e.completedShiftsCount, 0)],
    ['إجمالي النوبات الناقصة:', employees.reduce((sum, e) => sum + e.missingShiftsCount, 0)],
    ['متوسط نسبة الالتزام العام:', `${Math.round(employees.reduce((sum, e) => sum + e.completionRate, 0) / (employees.length || 1))}%`],
    [],
    ['جدول الموظفين والالتزام العام:'],
    [
      'رقم الموظف',
      'اسم الموظف',
      'أيام البصمات الفعلية',
      'إجمالي أيام الفترة',
      'النوبات المكتملة',
      'النوبات الناقصة',
      'إجمالي البصمات',
      'نسبة الالتزام',
      'حالة التدقيق'
    ]
  ];

  employees.forEach(emp => {
    summaryRows.push([
      String(emp.id),
      emp.name,
      String(emp.fingerprintDaysCount),
      String(emp.totalPeriodDays),
      String(emp.completedShiftsCount),
      String(emp.missingShiftsCount),
      String(emp.totalPunches),
      `${emp.completionRate}%`,
      emp.completionRate === 100 ? 'ملتزم بالكامل' : emp.completionRate >= 80 ? 'مقبول' : 'يحتاج مراجعة تدقيقية'
    ]);
  });

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'ملخص التدقيق الإداري');

  // 2. ورقة مصفوفة النوبات الكاملة (Complete Shifts Matrix)
  const matrixHeaders = [
    'رقم الموظف',
    'اسم الموظف',
    'تاريخ النوبة',
    'حالة النوبة',
    'عدد البصمات',
    'تفاصيل البصمات المسجلة',
    'النواقص المسجلة',
    'ملاحظات إدارية'
  ];

  const matrixRows: string[][] = [matrixHeaders];

  employees.forEach(emp => {
    emp.shifts.forEach(shift => {
      const punchesList = shift.punches_details.map(p => `[${p.period}: ${p.time}]`).join(' ، ');
      const missingList = (shift.missing_periods && shift.missing_periods.length > 0)
        ? shift.missing_periods.join(' ، ')
        : 'لا توجد نواقص';

      let note = '';
      let statusLabel: string = shift.status;
      if (shift.is_previous_shift) {
        statusLabel = 'معفاة (نوبة سابقة)';
        note = `بصمة خروج لنوبة سابقة (معفاة من نواقص الشهر الجاري) - تاريخ الخروج الفعلي: ${shift.exit_date_str || 'غير محدد'}`;
      } else if (shift.status === 'مكتملة') {
        note = 'نوبة مكتملة ومستوفية للشروط';
      } else {
        note = `نقص في: ${missingList}`;
      }

      matrixRows.push([
        String(emp.id),
        emp.name,
        shift.shift_date,
        statusLabel,
        String(shift.punches_count),
        punchesList,
        shift.is_previous_shift ? 'معفاة من نواقص الشهر الجاري' : missingList,
        note
      ]);
    });
  });

  const wsMatrix = XLSX.utils.aoa_to_sheet(matrixRows);
  XLSX.utils.book_append_sheet(wb, wsMatrix, 'مصفوفة النوبات التفصيلية');

  // 3. ورقة محضر النواقص وحالات المراجعة (Deficiencies Sheet)
  const deficiencyHeaders = [
    'رقم الموظف',
    'اسم الموظف',
    'تاريخ النوبة',
    'البصمات الناقصة',
    'البصمات المسجلة فعلياً',
    'أولوية المراجعة'
  ];

  const deficiencyRows: string[][] = [deficiencyHeaders];

  employees
    .slice()
    .sort((a, b) => a.completionRate - b.completionRate)
    .forEach(emp => {
      const deficientShifts = emp.shifts.filter(s => s.status === 'ناقصة' && !s.is_previous_shift);
      deficientShifts.forEach(shift => {
        const loggedPunches = shift.punches_details.map(p => `${p.period} (${p.time})`).join(' ، ') || 'لا توجد';
        const missed = (shift.missing_periods || []).join(' ، ') || 'غير محدد';
        const priority = emp.completionRate < 50 ? 'عاجلة جداً' : emp.completionRate < 80 ? 'متوسطة' : 'عادية';

        deficiencyRows.push([
          String(emp.id),
          emp.name,
          shift.shift_date,
          missed,
          loggedPunches,
          priority
        ]);
      });
    });

  const wsDeficiencies = XLSX.utils.aoa_to_sheet(deficiencyRows);
  XLSX.utils.book_append_sheet(wb, wsDeficiencies, 'محضر النواقص والفجوات');

  // كتابة وتنزيل الملف
  const cleanDate = new Date().toISOString().slice(0, 10);
  const outFileName = `تدقيق_بصمتي_${cleanDate}.xlsx`;
  XLSX.writeFile(wb, outFileName);
};
