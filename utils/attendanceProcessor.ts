import { ShiftReport, PunchDetail, EmployeeSummary, Rules } from '../types';

const getTimeInMinutes = (date: Date) => date.getHours() * 60 + date.getMinutes();

const getRuleMinutes = (timeStr: string) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

export const classifyPunch = (
  punchDate: Date,
  isFirst: boolean,
  isLast: boolean,
  shiftStartDate: Date,
  rules: Rules,
  isPreviousShiftContext: boolean = false
): string | null => {
  const t = getTimeInMinutes(punchDate);
  const periods = rules.TIME_PERIODS;
  const isNextDay =
    punchDate.toLocaleDateString('en-CA') !== shiftStartDate.toLocaleDateString('en-CA');

  // Mode: 3 Punches (أمر تقليل البصمات إلى 3)
  if (rules.PUNCH_MODE === '3_punches') {
    // 1. دخول صباحي (أولوية عند بداية النوبة في نفس اليوم ما لم تكن بصمة خروج لنوبة سابقة)
    if (periods["دخول صباحي"] && !isPreviousShiftContext) {
      const mornStart = getRuleMinutes(periods["دخول صباحي"].start);
      const mornEnd = getRuleMinutes(periods["دخول صباحي"].end);
      if (isFirst && !isNextDay && t >= (mornStart - 60) && t <= mornEnd) {
        return "دخول صباحي";
      }
    }

    // 2. بصمة الانصراف / الخروج
    if (periods["بصمة انصراف"] || periods["بصمة خروج"]) {
      const exitConfig = periods["بصمة انصراف"] || periods["بصمة خروج"];
      const exitStart = getRuleMinutes(exitConfig.start);
      const exitEnd = getRuleMinutes(exitConfig.end);
      if (
        isLast &&
        (isNextDay || isPreviousShiftContext || !isFirst) &&
        (isNextDay || (t >= exitStart && t <= exitEnd) || t >= 840)
      ) {
        return Object.keys(periods).find(k => k.includes('انصراف') || k.includes('خروج')) || "بصمة انصراف";
      }
    }

    // 3. إثبات التواجد / وسطية
    if (periods["إثبات التواجد"] || periods["بصمة وسطية"]) {
      const midKey = periods["إثبات التواجد"] ? "إثبات التواجد" : "بصمة وسطية";
      const midStart = getRuleMinutes(periods[midKey].start);
      const midEnd = getRuleMinutes(periods[midKey].end);
      if (t >= midStart && t <= midEnd) {
        return midKey;
      }
    }

    // Fallback classification based on timing
    if (t < 660 && !isPreviousShiftContext && !isNextDay) return "دخول صباحي";
    if (t >= 660 && t < 900) return periods["إثبات التواجد"] ? "إثبات التواجد" : "بصمة وسطية";
    return periods["بصمة انصراف"] ? "بصمة انصراف" : "بصمة خروج";
  }

  // Mode: 5 Punches (الاعتيادي 5 بصمات)
  // 1. دخول صباحي أولاً لأي بصمة أولى في نفس اليوم (ما لم تكن نوبة سابقة معفاة)
  if (periods["دخول صباحي"] && !isPreviousShiftContext) {
    const mornStart = getRuleMinutes(periods["دخول صباحي"].start);
    const mornEnd = getRuleMinutes(periods["دخول صباحي"].end);
    if (isFirst && !isNextDay && t >= mornStart && t <= mornEnd) {
      return "دخول صباحي";
    }
  }

  // 2. بصمة خروج: فقط لآخر بصمة عندما تكون في اليوم التالي، أو ليست البصمة الأولى، أو في سياق نوبة سابقة معفاة
  if (periods["بصمة خروج"]) {
    const exitStart = getRuleMinutes(periods["بصمة خروج"].start);
    const exitEnd = getRuleMinutes(periods["بصمة خروج"].end);
    if (
      isLast &&
      (isNextDay || !isFirst || isPreviousShiftContext) &&
      (isNextDay || t >= exitStart) &&
      t <= exitEnd
    ) {
      return "بصمة خروج";
    }
  }

  if (periods["بصمة ليلية"]) {
    const nightStart = getRuleMinutes(periods["بصمة ليلية"].start);
    const nightEnd = getRuleMinutes(periods["بصمة ليلية"].end);
    if (t >= nightStart || t <= nightEnd) {
      if (t > 1200 || t < 240) {
        return "بصمة ليلية";
      }
    }
  }

  if (periods["بصمة وسطية"]) {
    const midStart = getRuleMinutes(periods["بصمة وسطية"].start);
    const midEnd = getRuleMinutes(periods["بصمة وسطية"].end);
    if (t >= midStart && t <= midEnd) return "بصمة وسطية";
  }

  if (periods["بصمة مسائية"]) {
    const eveStart = getRuleMinutes(periods["بصمة مسائية"].start);
    const eveEnd = getRuleMinutes(periods["بصمة مسائية"].end);
    if (t >= eveStart && t <= eveEnd) return "بصمة مسائية";
  }

  // Fallback for morning exit on next day or previous shift exit
  if (isLast && (isNextDay || !isFirst || isPreviousShiftContext) && t <= 600) {
    return "بصمة خروج";
  }

  return null;
};

const getVal = (row: any, keys: string[]) => {
  const rowKeys = Object.keys(row);
  for (const k of keys) {
    const foundKey = rowKeys.find(rk => 
      rk.replace(/[-_ ]/g, '').toLowerCase() === k.replace(/[-_ ]/g, '').toLowerCase() ||
      rk.toLowerCase().includes(k.toLowerCase())
    );
    if (foundKey) return row[foundKey];
  }
  return null;
};

export const validateAttendanceData = (rawData: any[]): string | null => {
  if (!rawData || rawData.length === 0) {
    return 'الملف فارغ أو لا يحتوي على صفوف بيانات.';
  }

  const sampleRow = rawData.find(r => r && typeof r === 'object' && Object.keys(r).length > 0);
  if (!sampleRow) {
    return 'لم يتم العثور على أعمدة بيانات صالحة داخل الملف.';
  }

  const keys = Object.keys(sampleRow);
  const matchKey = (candidates: string[]) =>
    keys.some(rk =>
      candidates.some(
        k =>
          rk.replace(/[-_ ]/g, '').toLowerCase() === k.replace(/[-_ ]/g, '').toLowerCase() ||
          rk.toLowerCase().includes(k.toLowerCase())
      )
    );

  const hasId = matchKey(['ACNo', 'AC-No', 'EnrollID', 'No', 'رقم', 'معرف', 'ID']);
  const hasDate = matchKey(['Date', 'التاريخ', 'تاريخ']);
  const hasTime = matchKey(['Time', 'الوقت', 'وقت']);

  if (!hasId || !hasDate || !hasTime) {
    const missingCols: string[] = [];
    if (!hasId) missingCols.push('رقم الموظف (ACNo / ID)');
    if (!hasDate) missingCols.push('التاريخ (Date)');
    if (!hasTime) missingCols.push('الوقت (Time)');
    return `تعذر التعرف على الأعمدة الأساسية التالية: ${missingCols.join('، ')}.`;
  }

  return null;
};

export const processExcelData = (rawData: any[], rules: Rules): EmployeeSummary[] => {
  if (!rawData || rawData.length === 0) return [];

  const employeesMap: Map<string, { name: string, punches: Date[] }> = new Map();
  const monthFrequencyMap: Map<string, number> = new Map();
  
  rawData.forEach(row => {
    const idVal = getVal(row, ['ACNo', 'AC-No', 'EnrollID', 'No', 'رقم', 'معرف', 'ID']);
    if (idVal === null || idVal === undefined) return;
    const id = String(idVal).trim();
    
    const nameVal = getVal(row, ['Name', 'الاسم', 'اسم']) || `موظف (${id})`;
    const name = String(nameVal).trim();

    const dateVal = getVal(row, ['Date', 'التاريخ', 'تاريخ']);
    const timePart = String(getVal(row, ['Time', 'الوقت', 'وقت']) || "");
    
    if (!timePart || !timePart.trim()) return;

    let dt: Date;
    if (typeof dateVal === 'number') {
      // Excel serial date to JS Date
      const utcDays = Math.floor(dateVal - 25569);
      const utcValue = utcDays * 86400;
      const dateInfo = new Date(utcValue * 1000);
      dt = new Date(dateInfo.getFullYear(), dateInfo.getMonth(), dateInfo.getDate());
    } else if (dateVal instanceof Date) {
      dt = new Date(dateVal);
    } else if (typeof dateVal === 'string') {
      const cleanDate = dateVal.trim();
      // Match DD/MM/YYYY or DD-MM-YYYY
      const dmyMatch = cleanDate.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
      if (dmyMatch) {
        const day = parseInt(dmyMatch[1], 10);
        const month = parseInt(dmyMatch[2], 10) - 1;
        const year = parseInt(dmyMatch[3], 10);
        dt = new Date(year, month, day);
      } else {
        dt = new Date(cleanDate);
      }
    } else {
      dt = new Date(dateVal);
    }

    if (isNaN(dt.getTime())) return;

    const times = timePart.split(/[\s,]+/).filter(t => t.includes(':'));
    
    if (!employeesMap.has(id)) {
      employeesMap.set(id, { name, punches: [] });
    }
    
    const empData = employeesMap.get(id)!;
    if (name && empData.name.startsWith('موظف (')) empData.name = name;

    times.forEach(tStr => {
      const d = new Date(dt);
      const parts = tStr.split(':').map(Number);
      if (parts.length >= 2) {
        d.setHours(parts[0] || 0, parts[1] || 0, 0, 0);
        empData.punches.push(d);

        // Track month frequency (YYYY-MM)
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthFrequencyMap.set(monthKey, (monthFrequencyMap.get(monthKey) || 0) + 1);
      }
    });
  });

  // Find primary audited month in dataset (e.g. 2025-08 -> Month 8)
  let targetMonthKey = '';
  let maxCount = -1;
  monthFrequencyMap.forEach((count, key) => {
    if (count > maxCount) {
      maxCount = count;
      targetMonthKey = key;
    }
  });

  const targetMonthNum = targetMonthKey ? parseInt(targetMonthKey.split('-')[1], 10) : 0;
  const auditedMonthLabel = targetMonthNum ? `الشهر ${targetMonthNum}` : '';

  // Calculate unique dates in the target audited month
  const targetMonthDates = new Set<string>();
  employeesMap.forEach(empData => {
    empData.punches.forEach(p => {
      const pMonthKey = `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}`;
      if (!targetMonthKey || pMonthKey === targetMonthKey) {
        targetMonthDates.add(p.toLocaleDateString('en-CA'));
      }
    });
  });

  const sortedTargetDates = Array.from(targetMonthDates).sort();
  const firstAuditDate = sortedTargetDates.length > 0 ? sortedTargetDates[0] : '';
  const totalPeriodDays = Math.max(1, targetMonthDates.size);
  const expectedPeriodNames = Object.keys(rules.TIME_PERIODS);
  const allSummaries: EmployeeSummary[] = [];

  employeesMap.forEach((data, id) => {
    // Sort and deduplicate punches within 2 minutes of each other
    const rawSorted = data.punches.sort((a, b) => a.getTime() - b.getTime());
    const sortedPunches: Date[] = [];
    
    for (const p of rawSorted) {
      if (sortedPunches.length === 0) {
        sortedPunches.push(p);
      } else {
        const lastP = sortedPunches[sortedPunches.length - 1];
        const diffMinutes = Math.abs((p.getTime() - lastP.getTime()) / (1000 * 60));
        // If more than 2 minutes apart, accept as distinct punch
        if (diffMinutes >= 2) {
          sortedPunches.push(p);
        }
      }
    }

    const shiftsData: Date[][] = [];
    const empTargetMonthActiveDates = new Set<string>();
    
    sortedPunches.forEach(p => {
      const pMonthKey = `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}`;
      if (!targetMonthKey || pMonthKey === targetMonthKey) {
        empTargetMonthActiveDates.add(p.toLocaleDateString('en-CA'));
      }
    });

    if (sortedPunches.length > 0) {
      let currentShift: Date[] = [sortedPunches[0]];
      for (let i = 1; i < sortedPunches.length; i++) {
        const prevP = sortedPunches[i - 1];
        const currP = sortedPunches[i];
        const diffHours = (currP.getTime() - prevP.getTime()) / (1000 * 3600);

        const shiftStartDayStr = currentShift[0].toLocaleDateString('en-CA');
        const prevDayStr = prevP.toLocaleDateString('en-CA');
        const currDayStr = currP.toLocaleDateString('en-CA');

        const prevMins = prevP.getHours() * 60 + prevP.getMinutes();
        const currMins = currP.getHours() * 60 + currP.getMinutes();
        const isPrevMorningWindow = prevMins >= 300 && prevMins <= 630; // 05:00 إلى 10:30 صباحاً
        const isCurrMorningWindow = currMins >= 300 && currMins <= 630;

        // الحالة 1: انتهت النوبة ببصمة خروج صباحية في يوم تالٍ ليوم بداية النوبة، ثم جاءت بصمة جديدة بعد 4+ ساعات
        const isAfterPreviousDayExit =
          isPrevMorningWindow &&
          prevDayStr !== shiftStartDayStr &&
          diffHours >= 4;

        // الحالة 2: نوبة ليلية في أول يوم بالشهر (بصمة ليلية فجرية + خروج صباحي في نفس اليوم) ثم نوبة جديدة بعد 4+ ساعات
        const isAfterDayOneNightExit =
          isPrevMorningWindow &&
          currentShift.length >= 2 &&
          (currentShift[0].getHours() * 60 + currentShift[0].getMinutes()) < 300 &&
          diffHours >= 4;

        // الحالة 3: بصمة صباحية مفردة في اليوم الأول (خروج يتيم) أو بصمة دخول يتيمة أعقبها في اليوم التالي دوام كامل
        const nextP = sortedPunches[i + 1];
        const nextIsSameDayAsCurr = Boolean(
          nextP &&
          nextP.toLocaleDateString('en-CA') === currDayStr &&
          (nextP.getTime() - currP.getTime()) / (1000 * 3600) <= 14
        );
        const prevMonthKey = `${prevP.getFullYear()}-${String(prevP.getMonth() + 1).padStart(2, '0')}`;
        const isStandaloneMorningFollowedByNextDayShift =
          isPrevMorningWindow &&
          currentShift.length === 1 &&
          currDayStr !== prevDayStr &&
          diffHours >= 18 &&
          (
            (prevP.getDate() === 1 && Boolean(targetMonthKey && prevMonthKey === targetMonthKey)) ||
            (isCurrMorningWindow && nextIsSameDayAsCurr)
          );

        if (
          diffHours > rules.MAX_HOURS_BETWEEN_PUNCHES ||
          isAfterPreviousDayExit ||
          isAfterDayOneNightExit ||
          isStandaloneMorningFollowedByNextDayShift
        ) {
          shiftsData.push(currentShift);
          currentShift = [];
        }
        currentShift.push(currP);
      }
      if (currentShift.length > 0) shiftsData.push(currentShift);
    }

    const shiftsReports: ShiftReport[] = shiftsData.map(punchDates => {
      const shiftStart = punchDates[0];
      const shiftEnd = punchDates[punchDates.length - 1];
      const startDateStr = shiftStart.toLocaleDateString('en-CA');
      const startMonthKey = `${shiftStart.getFullYear()}-${String(shiftStart.getMonth() + 1).padStart(2, '0')}`;
      const exitDateStr = shiftEnd.toLocaleDateString('en-CA');

      // حساب دقائق وقت البداية ووقت النهاية بالدقائق للتحقق الدقيق
      const startMinutes = shiftStart.getHours() * 60 + shiftStart.getMinutes();
      const endMinutes = shiftEnd.getHours() * 60 + shiftEnd.getMinutes();
      const exitRuleEnd = rules.TIME_PERIODS["بصمة خروج"]
        ? getRuleMinutes(rules.TIME_PERIODS["بصمة خروج"].end)
        : 600;
      const maxExemptExitMinutes = Math.max(600, exitRuleEnd);

      // الحالة 1: نوبة بدأت في شهر سابق (مثلاً 31/07) وبصمة خروجها في الشهر الحالي (مثلاً 01/08).
      const isStartedInPriorMonth = Boolean(targetMonthKey && startMonthKey < targetMonthKey);

      // الحالة 2: بصمات اليوم الأول من الشهر (01) التابعة لنوبة سابقة:
      // - خروج يتيم في اليوم الأول (1 أو 2 بصمات من 05:00 حتى 10:00)
      // - أو نوبة ليلية من الشهر السابق (بصمة ليلية فجرية قبل 04:00 + بصمة خروج صباحية حتى 10:00)
      const isDayOneOfMonth = shiftStart.getDate() === 1;
      const isDayOneOrphanExit = Boolean(
        targetMonthKey &&
        startMonthKey === targetMonthKey &&
        isDayOneOfMonth &&
        punchDates.length >= 1 &&
        punchDates.length <= 2 &&
        (startMinutes >= 300 || startMinutes <= 240) &&
        endMinutes <= maxExemptExitMinutes
      );

      const isPreviousMonthShift = Boolean(isStartedInPriorMonth || isDayOneOrphanExit);

      const details: PunchDetail[] = [];
      const processedPeriods = new Set<string>();

      punchDates.forEach((p, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === punchDates.length - 1;
        const periodType =
          classifyPunch(p, isFirst, isLast, shiftStart, rules, isPreviousMonthShift) || "غير مصنفة";
        
        let isDuplicate = processedPeriods.has(periodType) && periodType !== "غير مصنفة";
        if (periodType === "بصمة خروج" || periodType === "بصمة انصراف") isDuplicate = false;

        details.push({
          time: p.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
          period: periodType,
          is_duplicate: isDuplicate,
          raw_datetime: p
        });

        if (!isDuplicate && periodType !== "غير مصنفة") {
          processedPeriods.add(periodType);
        }
      });

      const uniqueValidPeriods = new Set(details.filter(d => !d.is_duplicate && d.period !== "غير مصنفة").map(d => d.period));
      const missingPeriods = expectedPeriodNames.filter(pName => !uniqueValidPeriods.has(pName));
      const isComplete = uniqueValidPeriods.size >= rules.REQUIRED_PUNCHES_PER_SHIFT;

      if (isPreviousMonthShift) {
        // كما طلب المستخدم تماماً:
        // "لا تظهر اليوم الذي يسبقها مثلا 31/7 بل اكتب بصمة خروج لنوبة سابقة ولا تحتسبها ضمن النوبات الشهر 8"
        return {
          employee_id: id,
          employee_name: data.name,
          shift_date: 'بصمة خروج لنوبة سابقة',
          punches_details: details,
          punches_count: uniqueValidPeriods.size,
          status: 'نوبة سابقة',
          missing_periods: [], // معفاة تماماً ولا تحتسب نواقص
          is_previous_shift: true,
          previous_shift_label: 'بصمة خروج لنوبة سابقة',
          exit_date_str: exitDateStr
        };
      }

      return {
        employee_id: id,
        employee_name: data.name,
        shift_date: startDateStr,
        punches_details: details,
        punches_count: uniqueValidPeriods.size,
        status: isComplete ? 'مكتملة' : 'ناقصة',
        missing_periods: missingPeriods,
        is_previous_shift: false
      };
    });

    // فلترة النوبات الخاصة بالشهر المدقق فقط لاحتساب النسب والنواقص
    // "ولا تحتسبها ضمن النوبات الشهر 8"
    const currentMonthShifts = shiftsReports.filter(s => !s.is_previous_shift && s.punches_count > 0);
    
    // إذا لم تكن هناك أي نوبات للشهر أو كان للموظف فقط بصمة خروج لنوبة سابقة
    const totalValidUniquePunches = currentMonthShifts.reduce((sum, s) => sum + s.punches_count, 0);
    const completedShiftsCount = currentMonthShifts.filter(s => s.status === 'مكتملة').length;
    const missingShiftsCount = currentMonthShifts.filter(s => s.status === 'ناقصة').length;

    const completionRate = currentMonthShifts.length === 0 
      ? 100 
      : Math.round((completedShiftsCount / currentMonthShifts.length) * 100);

    const performanceScore = currentMonthShifts.length === 0 
      ? 100 
      : Math.min(100, Math.round((totalValidUniquePunches / (currentMonthShifts.length * rules.REQUIRED_PUNCHES_PER_SHIFT)) * 100));

    const isEligible = currentMonthShifts.length > 0 ? (completedShiftsCount === currentMonthShifts.length) : true;

    allSummaries.push({
      id: id,
      name: data.name,
      shifts: shiftsReports, // نحتفظ بها للعرض في سجل الموظف ولكنها موسومة بـ is_previous_shift
      totalPunches: totalValidUniquePunches,
      completionRate: completionRate,
      performanceScore: performanceScore,
      isEligible: isEligible,
      fingerprintDaysCount: empTargetMonthActiveDates.size,
      totalPeriodDays: totalPeriodDays,
      missingShiftsCount: missingShiftsCount,
      completedShiftsCount: completedShiftsCount,
      auditedMonthLabel: auditedMonthLabel
    });
  });

  return allSummaries.sort((a, b) => {
    const numA = parseInt(String(a.id).replace(/\D/g, '')) || 0;
    const numB = parseInt(String(b.id).replace(/\D/g, '')) || 0;
    return numA - numB;
  });
};
