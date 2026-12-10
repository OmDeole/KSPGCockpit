import {
  CapacityCriticality,
  ExplodedBOMComponentSummary,
  FGWeekProductionCockpitItem,
  LineCapacityConfigState,
  LineCapacityDailySlot,
  LineCapacityFGLoadItem,
  LineCapacityMasterItem,
  LineCapacitySummary,
  LineCapacityWeekResult,
  MB51TransactionItem,
  MonthlyPlanItem,
  VendorDeliverySchedule,
  WeekDefinition,
} from '../types';

export const DEFAULT_LINE_CAPACITY_CONFIG: LineCapacityConfigState = {
  defaultEfficiency: 0.8,
  defaultEfficiencyPct: 80,
  hoursPerShift: 7.5,
  shiftsPerDay: 3,
  hoursPerDay: 22.5,
  sundayToggles: {},
  sundayTogglesByWeek: {},
  knownLines: [],
};

const LEGACY_LINE_ALIASES: Record<string, string> = {
  'A-PMP1': 'Line-1',
  'LINE A-PMP1': 'Line-1',
  'A-PMP2': 'Line-2',
  'LINE A-PMP2': 'Line-2',
  'A-OIL2': 'Line-3',
  'LINE A-OIL2': 'Line-3',
};

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const round2 = (n: number): number => Math.round(n * 100) / 100;

export function normalizeCapacityLineName(rawLine?: string): string {
  const cleaned = (rawLine || '').trim();
  if (!cleaned) return 'Unassigned';
  return LEGACY_LINE_ALIASES[cleaned.toUpperCase()] || cleaned;
}

/**
 * Resolves an efficiency ratio in (0, 1].
 * Accepts either percentage (e.g. 80 -> 0.8) or decimal ratio (e.g. 0.8 -> 0.8).
 * Falls back to configDefault (default 0.8) when itemEfficiency is null/undefined/<= 0.
 */
export function resolveEfficiencyRatio(
  itemEfficiency: number | null | undefined,
  configDefault: number = 0.8
): number {
  const fallback =
    configDefault > 0
      ? configDefault > 1
        ? configDefault / 100
        : configDefault
      : 0.8;

  if (itemEfficiency === null || itemEfficiency === undefined || itemEfficiency <= 0) {
    return fallback;
  }
  return itemEfficiency > 1 ? itemEfficiency / 100 : itemEfficiency;
}

/**
 * Computes calendar days & scheduled working days for a week.
 * By default Sundays are excluded; when sundayEnabled is true, Sundays are included as working days.
 */
export function getWeekWorkingDaysInfo(
  week: WeekDefinition,
  sundayEnabled: boolean = false
): {
  totalCalendarDays: number;
  sundaysCount: number;
  workingDaysCount: number;
  slots: Array<{ date: string; dayOfWeek: string; isSunday: boolean; isWorkingDay: boolean }>;
} {
  if (week.startDate && week.endDate) {
    const start = new Date(`${week.startDate}T00:00:00`);
    const end = new Date(`${week.endDate}T00:00:00`);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end) {
      const slots: Array<{ date: string; dayOfWeek: string; isSunday: boolean; isWorkingDay: boolean }> = [];
      let sundaysCount = 0;
      const cursor = new Date(start);
      let guard = 0;
      while (cursor <= end && guard < 31) {
        guard++;
        const yyyy = cursor.getFullYear();
        const mm = String(cursor.getMonth() + 1).padStart(2, '0');
        const dd = String(cursor.getDate()).padStart(2, '0');
        const dayIdx = cursor.getDay();
        const isSunday = dayIdx === 0;
        if (isSunday) sundaysCount++;
        slots.push({
          date: `${yyyy}-${mm}-${dd}`,
          dayOfWeek: WEEKDAY_NAMES[dayIdx],
          isSunday,
          isWorkingDay: !isSunday || sundayEnabled,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      const workingDaysCount = slots.filter((s) => s.isWorkingDay).length;
      return {
        totalCalendarDays: slots.length,
        sundaysCount,
        workingDaysCount,
        slots,
      };
    }
  }

  const totalCalendarDays = week.daysCount || 7;
  const nonSundayDays = week.workingDays || Math.max(1, totalCalendarDays - 1);
  const sundaysCount = Math.max(0, totalCalendarDays - nonSundayDays);
  const workingDaysCount = sundayEnabled ? totalCalendarDays : nonSundayDays;
  return {
    totalCalendarDays,
    sundaysCount,
    workingDaysCount,
    slots: [],
  };
}

export function classifyCapacityCriticality(
  utilizationPct: number,
  hasMissingRate: boolean,
  hasDemand: boolean
): CapacityCriticality {
  if (hasDemand && hasMissingRate) return 'CRITICAL';
  if (utilizationPct > 100) return 'CRITICAL';
  if (utilizationPct >= 85) return 'MEDIUM';
  return 'LOW';
}

function isDateWithinWeek(dateStr: string, week: WeekDefinition): boolean {
  if (!dateStr || !week.startDate || !week.endDate) return false;
  return dateStr >= week.startDate && dateStr <= week.endDate;
}

interface MaterialDelayResult {
  lostDays: number;
  lostDates: Set<string>;
  bottleneckCode?: string;
  bottleneckDesc?: string;
  readyDate?: string;
}

/**
 * Simulates material availability across the week's working dates for an FG's exploded BOM.
 * Any working day where on-hand stock + deliveries arrived by that date cannot sustain
 * that day's burn counts as a lost day, identifying the worst bottleneck component.
 */
function computeFGMaterialDelay(
  explodedBOM: ExplodedBOMComponentSummary[],
  balanceQty: number,
  week: WeekDefinition,
  workingDates: string[],
  fallbackSchedules: VendorDeliverySchedule[]
): MaterialDelayResult {
  if (balanceQty <= 0 || explodedBOM.length === 0 || workingDates.length === 0) {
    return { lostDays: 0, lostDates: new Set<string>() };
  }

  let worst: MaterialDelayResult = { lostDays: 0, lostDates: new Set<string>() };

  explodedBOM.forEach((comp) => {
    const bomQty = Number(comp.bomQty || 0);
    if (bomQty <= 0) return;

    const requiredTotal = balanceQty * bomQty;
    const initialStock = Math.max(0, Number(comp.currentStock || 0));

    if (initialStock + 1e-6 >= requiredTotal) {
      return;
    }

    const rawSchedules =
      comp.deliverySchedules && comp.deliverySchedules.length > 0
        ? comp.deliverySchedules
        : fallbackSchedules.filter(
            (s) =>
              s.componentCode === comp.componentCode &&
              s.deliveryStatus !== 'CANCELLED' &&
              (s.weekId === week.id || isDateWithinWeek(s.expectedDeliveryDate, week))
          );

    const activeDeliveries = rawSchedules
      .filter((s) => s.deliveryStatus !== 'CANCELLED' && Number(s.promisedQty || 0) > 0)
      .slice()
      .sort((a, b) => a.expectedDeliveryDate.localeCompare(b.expectedDeliveryDate));

    const dailyBurn = requiredTotal / workingDates.length;
    let runningStock = initialStock;
    let deliveryIdx = 0;
    let lostDays = 0;
    const lostDates = new Set<string>();
    let readyDate: string | undefined;

    // Credit any delivery dated strictly before the first working day
    while (
      deliveryIdx < activeDeliveries.length &&
      activeDeliveries[deliveryIdx].expectedDeliveryDate < workingDates[0]
    ) {
      runningStock += Number(activeDeliveries[deliveryIdx].promisedQty || 0);
      deliveryIdx++;
    }

    workingDates.forEach((dayStr) => {
      while (
        deliveryIdx < activeDeliveries.length &&
        activeDeliveries[deliveryIdx].expectedDeliveryDate <= dayStr
      ) {
        runningStock += Number(activeDeliveries[deliveryIdx].promisedQty || 0);
        if (!readyDate && runningStock + 1e-6 >= dailyBurn) {
          readyDate = activeDeliveries[deliveryIdx].expectedDeliveryDate;
        }
        deliveryIdx++;
      }

      if (runningStock + 1e-6 >= dailyBurn) {
        runningStock -= dailyBurn;
      } else {
        lostDays += 1;
        lostDates.add(dayStr);
      }
    });

    if (lostDays > worst.lostDays) {
      worst = {
        lostDays,
        lostDates,
        bottleneckCode: comp.componentCode,
        bottleneckDesc: comp.componentDescription,
        readyDate: readyDate || activeDeliveries[0]?.expectedDeliveryDate,
      };
    }
  });

  return worst;
}

export interface ComputeLineCapacityParams {
  selectedMonth: string;
  selectedWeekId: string;
  weeks: WeekDefinition[];
  monthlyPlans: MonthlyPlanItem[];
  capacityMasters: LineCapacityMasterItem[];
  fgHeaders?: Array<{
    fgCode: string;
    fgDescription?: string;
    miniFactory?: string;
    line?: string;
  }>;
  mb51List?: MB51TransactionItem[];
  cockpitItems?: FGWeekProductionCockpitItem[];
  vendorDeliverySchedules?: VendorDeliverySchedule[];
  config?: Partial<LineCapacityConfigState>;
  includePriorBacklog?: boolean;
}

/**
 * Pure line capacity planning engine.
 * - Uses each FG's cockpit balance quantity (week plan + prior backlog - MB51 101 actuals produced).
 * - Applies FG output/hr & efficiency (falling back to config.defaultEfficiency = 0.8).
 * - Computes working days excluding Sundays (unless toggled ON per line/week) and subtracts
 *   any late-material shortage delay days, naming the bottleneck component.
 */
export function computeLineCapacitySummaries(
  params: ComputeLineCapacityParams
): LineCapacityWeekResult {
  const {
    selectedMonth,
    selectedWeekId,
    weeks,
    monthlyPlans,
    capacityMasters,
    fgHeaders = [],
    mb51List = [],
    cockpitItems = [],
    vendorDeliverySchedules = [],
    config: rawConfig,
    includePriorBacklog = true,
  } = params;

  const defaultEfficiency =
    rawConfig?.defaultEfficiency !== undefined && rawConfig.defaultEfficiency > 0
      ? rawConfig.defaultEfficiency > 1
        ? rawConfig.defaultEfficiency / 100
        : rawConfig.defaultEfficiency
      : DEFAULT_LINE_CAPACITY_CONFIG.defaultEfficiency;

  const hoursPerShift =
    rawConfig?.hoursPerShift !== undefined && rawConfig.hoursPerShift > 0
      ? rawConfig.hoursPerShift
      : DEFAULT_LINE_CAPACITY_CONFIG.hoursPerShift;

  const shiftsPerDay =
    rawConfig?.shiftsPerDay !== undefined && rawConfig.shiftsPerDay > 0
      ? rawConfig.shiftsPerDay
      : DEFAULT_LINE_CAPACITY_CONFIG.shiftsPerDay;

  const monthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  const selectedWeek: WeekDefinition =
    monthWeeks.find((w) => w.id === selectedWeekId) ||
    monthWeeks[0] || {
      id: selectedWeekId || `w-${selectedMonth}-01`,
      month: selectedMonth,
      weekNo: 1,
      weekLabel: 'Week 1',
      startDate: `${selectedMonth}-01`,
      endDate: `${selectedMonth}-07`,
      daysCount: 7,
      workingDays: 6,
    };

  const sundayToggles =
    rawConfig?.sundayToggles ||
    rawConfig?.sundayTogglesByWeek?.[selectedWeek.id] ||
    {};

  const resolvedConfig: LineCapacityConfigState = {
    defaultEfficiency: round2(defaultEfficiency * 100) / 100,
    defaultEfficiencyPct: round2(defaultEfficiency * 100),
    hoursPerShift,
    shiftsPerDay,
    hoursPerDay: round2(hoursPerShift * shiftsPerDay),
    sundayToggles,
    sundayTogglesByWeek: rawConfig?.sundayTogglesByWeek || {},
    knownLines: rawConfig?.knownLines || [],
    updatedBy: rawConfig?.updatedBy,
    updatedAt: rawConfig?.updatedAt,
  };

  // Lookup maps
  const masterByFg = new Map<string, LineCapacityMasterItem>();
  capacityMasters.forEach((m) => {
    masterByFg.set(m.fgCode, m);
  });

  const headerByFg = new Map<
    string,
    { fgCode: string; fgDescription?: string; miniFactory?: string; line?: string }
  >();
  fgHeaders.forEach((h) => {
    headerByFg.set(h.fgCode, h);
  });

  const cockpitByFg = new Map<string, FGWeekProductionCockpitItem>();
  cockpitItems.forEach((ci) => {
    cockpitByFg.set(ci.fgCode, ci);
  });

  const priorWeeks = monthWeeks.filter((w) => w.weekNo < selectedWeek.weekNo);
  const monthPlans = monthlyPlans.filter((p) => p.month === selectedMonth);

  const planByFg = new Map<string, MonthlyPlanItem>();
  monthPlans.forEach((p) => {
    planByFg.set(p.fgCode, p);
  });

  const allFgCodes = new Set<string>([
    ...Array.from(planByFg.keys()),
    ...Array.from(masterByFg.keys()),
    ...Array.from(cockpitByFg.keys()),
  ]);

  const fgLoadsByLine = new Map<
    string,
    {
      fgItem: LineCapacityFGLoadItem;
      explodedBOM: ExplodedBOMComponentSummary[];
    }[]
  >();
  const miniFactoryByLine = new Map<string, string>();

  allFgCodes.forEach((fgCode) => {
    const plan = planByFg.get(fgCode);
    const master = masterByFg.get(fgCode);
    const header = headerByFg.get(fgCode);
    const cockpitItem = cockpitByFg.get(fgCode);

    const rawLine = master?.line || header?.line || cockpitItem?.line || '';
    const lineName = normalizeCapacityLineName(rawLine);
    const hasMissingHeader = !header && !master?.line;
    const miniFactory =
      lineName === 'Unassigned'
        ? 'Unassigned'
        : master?.miniFactory || header?.miniFactory || cockpitItem?.miniFactory || 'Pumps_Division';
    if (miniFactory && !miniFactoryByLine.has(lineName)) {
      miniFactoryByLine.set(lineName, miniFactory);
    }

    let planTarget = 0;
    let priorBacklog = 0;
    let grossTarget = 0;
    let actualProd = 0;
    let balanceQty = 0;

    if (cockpitItem) {
      // Reuse numbers already computed by cockpit engine (backend or mondayReviewEngine)
      planTarget = Number(cockpitItem.currentWeekPlanTarget || 0);
      priorBacklog = Number(cockpitItem.priorBacklog || 0);
      grossTarget = Number(cockpitItem.totalWeekGrossTarget || planTarget + priorBacklog);
      actualProd = Number(cockpitItem.currentWeekActualProd || 0);
      balanceQty =
        cockpitItem.currentWeekRemainingToBuild !== undefined
          ? Math.max(0, Number(cockpitItem.currentWeekRemainingToBuild))
          : Math.max(0, grossTarget - actualProd);
    } else {
      planTarget = plan ? Number(plan.weeklyBreakdown?.[selectedWeek.id] || 0) : 0;
      if (plan && includePriorBacklog && priorWeeks.length > 0) {
        priorBacklog = priorWeeks.reduce((acc, pw) => {
          const pwTarget = Number(plan.weeklyBreakdown?.[pw.id] || 0);
          const pwActual = mb51List
            .filter(
              (tx) =>
                tx.movementType === '101' &&
                tx.partNumber === fgCode &&
                (tx.weekId === pw.id || isDateWithinWeek(tx.postingDate, pw))
            )
            .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);
          return acc + Math.max(0, pwTarget - pwActual);
        }, 0);
      }
      grossTarget = planTarget + priorBacklog;
      actualProd = mb51List
        .filter(
          (tx) =>
            tx.movementType === '101' &&
            tx.partNumber === fgCode &&
            (tx.weekId === selectedWeek.id || isDateWithinWeek(tx.postingDate, selectedWeek))
        )
        .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);
      balanceQty = Math.max(0, grossTarget - actualProd);
    }

    const maxOutputPerHr = master ? Number(master.maxOutputPerHr || 0) : 0;
    const effRatio = resolveEfficiencyRatio(master?.efficiency, defaultEfficiency);
    const effPct = round2(effRatio * 100);
    const effectiveOutputPerHr = round2(maxOutputPerHr * effRatio);
    const hasMissingRate = balanceQty > 0 && effectiveOutputPerHr <= 0;

    const requiredHoursRaw =
      effectiveOutputPerHr > 0 && balanceQty > 0 ? balanceQty / effectiveOutputPerHr : 0;
    const requiredShiftsRaw = hoursPerShift > 0 ? requiredHoursRaw / hoursPerShift : 0;

    const fgItem: LineCapacityFGLoadItem = {
      fgCode,
      fgDescription:
        cockpitItem?.fgDescription ||
        plan?.fgDescription ||
        master?.fgDescription ||
        header?.fgDescription ||
        fgCode,
      customerName: cockpitItem?.customerName || plan?.customerName,
      miniFactory,
      line: lineName,
      planTarget,
      priorBacklog,
      grossTarget,
      actualProd,
      balanceQty,
      maxOutputPerHr,
      efficiencyPct: effPct,
      effectiveOutputPerHr,
      requiredHours: round2(requiredHoursRaw),
      requiredShifts: round2(requiredShiftsRaw),
      hasMissingRate,
      hasMissingHeader,
      materialLostDays: 0,
    };

    const existingList = fgLoadsByLine.get(lineName) || [];
    existingList.push({
      fgItem,
      explodedBOM: cockpitItem?.explodedBOM || [],
    });
    fgLoadsByLine.set(lineName, existingList);
  });

  const sortedLineNames = Array.from(fgLoadsByLine.keys()).sort((a, b) => {
    if (a === 'Unassigned') return 1;
    if (b === 'Unassigned') return -1;
    return a.localeCompare(b, undefined, { numeric: true });
  });

  const lines: LineCapacitySummary[] = sortedLineNames.map((lineName) => {
    const entries = (fgLoadsByLine.get(lineName) || []).sort((a, b) =>
      a.fgItem.fgCode.localeCompare(b.fgItem.fgCode)
    );
    const sundayEnabled = Boolean(sundayToggles[lineName]);
    const dayInfo = getWeekWorkingDaysInfo(selectedWeek, sundayEnabled);
    const workingDates = dayInfo.slots.filter((s) => s.isWorkingDay).map((s) => s.date);

    // Compute late-material delay per FG and aggregate line bottleneck
    let lineWorstDelay: MaterialDelayResult = { lostDays: 0, lostDates: new Set<string>() };
    const fgItems: LineCapacityFGLoadItem[] = entries.map(({ fgItem, explodedBOM }) => {
      const delay = computeFGMaterialDelay(
        explodedBOM,
        fgItem.balanceQty,
        selectedWeek,
        workingDates,
        vendorDeliverySchedules
      );
      if (delay.lostDays > lineWorstDelay.lostDays) {
        lineWorstDelay = delay;
      }
      return {
        ...fgItem,
        materialLostDays: delay.lostDays,
        bottleneckComponentCode: delay.bottleneckCode,
        bottleneckComponentDesc: delay.bottleneckDesc,
        materialReadyDate: delay.readyDate,
      };
    });

    const scheduledWorkingDaysCount = dayInfo.workingDaysCount;
    const materialLostDays = Math.min(scheduledWorkingDaysCount, lineWorstDelay.lostDays);
    const effectiveWorkingDaysCount = Math.max(0, scheduledWorkingDaysCount - materialLostDays);

    const availableShifts = round2(effectiveWorkingDaysCount * shiftsPerDay);
    const availableHours = round2(availableShifts * hoursPerShift);

    const totalPlanTarget = fgItems.reduce((s, item) => s + item.planTarget, 0);
    const totalPriorBacklog = fgItems.reduce((s, item) => s + item.priorBacklog, 0);
    const totalGrossTarget = fgItems.reduce((s, item) => s + item.grossTarget, 0);
    const totalActualProd = fgItems.reduce((s, item) => s + item.actualProd, 0);
    const totalBalanceQty = fgItems.reduce((s, item) => s + item.balanceQty, 0);

    const exactRequiredHours = fgItems.reduce((s, item) => {
      if (item.effectiveOutputPerHr > 0 && item.balanceQty > 0) {
        return s + item.balanceQty / item.effectiveOutputPerHr;
      }
      return s;
    }, 0);
    const exactRequiredShifts = hoursPerShift > 0 ? exactRequiredHours / hoursPerShift : 0;

    const totalRequiredHours = round2(exactRequiredHours);
    const totalRequiredShifts = round2(exactRequiredShifts);
    const requiredShiftsPerDay =
      effectiveWorkingDaysCount > 0
        ? round2(exactRequiredShifts / effectiveWorkingDaysCount)
        : exactRequiredShifts > 0
        ? round2(Math.max(exactRequiredShifts, shiftsPerDay + 0.01))
        : 0;

    const spareHours = round2(availableHours - exactRequiredHours);
    const spareShifts = round2(availableShifts - exactRequiredShifts);
    const utilizationPct =
      availableHours > 0
        ? round2((exactRequiredHours / availableHours) * 100)
        : exactRequiredHours > 0
        ? 999
        : 0;

    const missingCapacityFGs = fgItems
      .filter((item) => item.hasMissingRate)
      .map((item) => item.fgCode);
    const missingHeaderFGs = fgItems
      .filter((item) => item.hasMissingHeader)
      .map((item) => item.fgCode);

    const criticality = classifyCapacityCriticality(
      utilizationPct,
      missingCapacityFGs.length > 0,
      totalBalanceQty > 0
    );

    const perWorkingDayHours =
      effectiveWorkingDaysCount > 0 ? exactRequiredHours / effectiveWorkingDaysCount : 0;
    const perWorkingDayShifts =
      effectiveWorkingDaysCount > 0 ? exactRequiredShifts / effectiveWorkingDaysCount : 0;
    const dailyAvailHours = round2(shiftsPerDay * hoursPerShift);

    const dailySchedule: LineCapacityDailySlot[] = dayInfo.slots.map((slot) => {
      const isLostToMaterial = slot.isWorkingDay && lineWorstDelay.lostDates.has(slot.date);
      const isProductiveDay = slot.isWorkingDay && !isLostToMaterial;
      const allocHours = isProductiveDay ? round2(perWorkingDayHours) : 0;
      const allocShifts = isProductiveDay ? round2(perWorkingDayShifts) : 0;
      const availShiftsToday = isProductiveDay ? shiftsPerDay : 0;
      const availHoursToday = isProductiveDay ? dailyAvailHours : 0;
      const dayUtil =
        availHoursToday > 0 ? round2((allocHours / availHoursToday) * 100) : 0;

      return {
        date: slot.date,
        dayOfWeek: slot.dayOfWeek,
        isSunday: slot.isSunday,
        isWorkingDay: isProductiveDay,
        allocatedHours: allocHours,
        allocatedShifts: allocShifts,
        availableShifts: availShiftsToday,
        availableHours: availHoursToday,
        utilizationPct: dayUtil,
      };
    });

    return {
      line: lineName,
      miniFactory: miniFactoryByLine.get(lineName) || 'Pumps_Division',
      weekId: selectedWeek.id,
      weekNo: selectedWeek.weekNo,
      weekLabel: selectedWeek.weekLabel,
      sundayEnabled,
      totalCalendarDays: dayInfo.totalCalendarDays,
      sundaysCount: dayInfo.sundaysCount,
      scheduledWorkingDaysCount,
      materialLostDays,
      workingDaysCount: effectiveWorkingDaysCount,
      materialBottleneckCode: lineWorstDelay.bottleneckCode,
      materialBottleneckDesc: lineWorstDelay.bottleneckDesc,
      materialReadyDate: lineWorstDelay.readyDate,
      hoursPerShift,
      shiftsPerDay,
      availableHours,
      availableShifts,
      totalPlanTarget,
      totalPriorBacklog,
      totalGrossTarget,
      totalActualProd,
      totalBalanceQty,
      totalRequiredHours,
      totalRequiredShifts,
      requiredShiftsPerDay,
      spareHours,
      spareShifts,
      utilizationPct,
      criticality,
      missingCapacityFGs,
      missingHeaderFGs,
      fgItems,
      dailySchedule,
    };
  });

  const totalGrossTarget = lines.reduce((s, l) => s + l.totalBalanceQty, 0);
  const totalRequiredHours = round2(lines.reduce((s, l) => s + l.totalRequiredHours, 0));
  const totalAvailableHours = round2(lines.reduce((s, l) => s + l.availableHours, 0));
  const totalRequiredShifts = round2(lines.reduce((s, l) => s + l.totalRequiredShifts, 0));
  const totalAvailableShifts = round2(lines.reduce((s, l) => s + l.availableShifts, 0));

  return {
    month: selectedMonth,
    week: selectedWeek,
    hasDefinedWeeks: monthWeeks.length > 0,
    capacityMasterCount: capacityMasters.length,
    config: resolvedConfig,
    lines,
    totals: {
      totalLines: lines.length,
      totalGrossTarget,
      totalRequiredHours,
      totalAvailableHours,
      totalRequiredShifts,
      totalAvailableShifts,
      overallUtilizationPct:
        totalAvailableHours > 0 ? round2((totalRequiredHours / totalAvailableHours) * 100) : 0,
      criticalLinesCount: lines.filter((l) => l.criticality === 'CRITICAL').length,
      mediumLinesCount: lines.filter((l) => l.criticality === 'MEDIUM').length,
      lowLinesCount: lines.filter((l) => l.criticality === 'LOW').length,
    },
  };
}
