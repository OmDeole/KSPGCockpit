export interface OpenImpactAction {
  id: string;
  kaizenSrNo: string;
  kaizenTitle: string;
  department: string;
  category: 'Man' | 'Machine' | 'Material' | 'Method' | 'Measurement' | 'Safety' | 'Horizontal Deployment';
  impactDescription: string;
  assignedOwner: string;
  targetDate: string;
  status: 'Open' | 'In Progress' | 'Closed';
  actionTaken: string;
  closedDate?: string;
  verifiedBy?: string;
  createdAt: string;
}

export interface ImpactItem {
  required: boolean;
  description?: string;
  assignedTo: string; // Default is the Kaizen initiator
  status: 'Pending' | 'Completed' | 'Not Required';
  completedBy?: string;
  completedDate?: string;
  notes?: string;
}

export interface AllocatedResource {
  id: string;
  name: string;
  role: string; // e.g., Quality Engineer, Safety Officer, Process Lead
  taskAssigned: string; // e.g. "PFMEA Revision", "PFD Drawing", "Safety Risk Assessment"
}

export interface KaizenImpactAssessment {
  decidedInReview: boolean;
  reviewedDate?: string;
  reviewedBy?: string;
  fiveMChange: ImpactItem;
  safetyImpact: ImpactItem;
  pfdUpdate: ImpactItem;
  pfmeaUpdate: ImpactItem;
  allocatedResources: AllocatedResource[];
  overallClosureStatus: 'Pending Review' | 'Actions Allocated' | 'In-Progress' | 'Fully Closed';
  closedBy?: string;
  closureDate?: string;
  closureRemarks?: string;
}

export interface Kaizen {
  id: string;
  srNo: string;
  month: string;
  suggestionDate: string;
  title: string;
  problemBefore: string;
  counterMeasureAfter: string;
  area: string;
  minifactory: string;
  location: string;
  machine: string;
  closingTargetDate: string;
  implementedDate: string;
  costSave: number;
  benefits: {
    p: boolean; // Productivity
    q: boolean; // Quality
    c: boolean; // Cost
    d: boolean; // Delivery
    s: boolean; // Safety
    m: boolean; // Morale
  };
  ideaBy: string;
  implementedBy: string;
  preparedBy: string;
  approvedBy: string;
  verifiedBy: string;
  status: 'Pending' | 'Approved' | 'Good Point' | 'Rejected';
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  remark: string;
  photoBefore: string; // Base64 or image URL
  photoAfter: string;  // Base64 or image URL
  result: string;
  impactAssessment?: KaizenImpactAssessment;
  cftVotes?: { voterName: string; rank: 1 | 2 | 3 }[];
  createdAt: string;
}

export interface RedFlagStageAudit {
  stage: 'Detection' | 'Containment' | 'RootCause' | 'CAPA' | 'Effectiveness' | 'Sustenance';
  completedAt: string;
  completedBy: string;
  signOffRole?: string;
  notes?: string;
}

export interface MonthSustenanceCheck {
  month: 1 | 2 | 3;
  targetDays: 30 | 60 | 90;
  scheduledDate: string;
  auditDate?: string;
  auditor?: string;
  status: 'Pending' | 'Passed' | 'Recurrence Detected';
  observations?: string;
  photoEvidence?: string;
}

export type RedFlagRole = 'Initiator' | 'Target Person' | 'Quality Custodian' | 'Plant Head';

export interface RedFlag {
  id: string;
  srNo: string;
  raisedDate: string;
  raisedBy: string;
  raisedByDepartment: string;
  raisedByRole?: string;
  mfName: string;
  lineAreaName: string;
  modelName: string;
  stationName: string;
  redFlagNo: string;
  status: 'Open' | 'Contained' | 'In-Progress' | 'Under-Sustenance' | 'Closed';
  redFlagType: 'Quality' | 'Process' | 'Machine' | 'Safety' | 'Material' | '5S';
  redFlagSubType: string;
  severity?: 'Critical (Line Stop)' | 'Major (Quarantine)' | 'Moderate (Rework)';
  category5M?: 'Man' | 'Machine' | 'Material' | 'Method' | 'Measurement' | 'Environment';
  responsibleDepartment: string;
  targetDepartment: string;
  targetPerson: string;
  redFlagDescription: string;
  evidencePhoto: string;
  countermeasurePhoto?: string;
  teamLeader: string;
  repetitiveOccurrence: 'First Time' | 'Repetitive';
  closureResponsibility: string;

  // QA Custodianship (QA is custodian of Red Flag)
  qaCustodian: string;
  qaCustodianStatus?: 'Review Pending' | 'Containment Approved' | 'CAPA Verified' | 'In Sustenance' | 'Closed Approved';
  qaCustodianNotes?: string;

  // Stage 2: Immediate Containment & Quarantine Controls (By Target Person)
  raisedTimestamp?: string;
  containmentTimestamp?: string;
  containmentTimeGap?: string;
  containmentStatus?: 'Pending' | 'Contained' | 'Verified';
  suspectQtyQuarantined?: number;
  quarantineTagNo?: string;
  quarantineLocation?: string;
  sortingQtyInspected?: number;
  sortingQtyOk?: number;
  sortingQtyRejected?: number;
  containmentAction?: string;
  containmentVerifiedBy?: string;
  containmentVerifiedDate?: string;
  immediateActionTaken?: string;
  actionTakenBy?: string;
  actionTakenDate?: string;

  // Stage 3: Cross-Module Escalation & Linkages
  linkedPpsrId?: string;
  linkedPpsrNo?: string;
  linkedKaizenId?: string;
  linkedKaizenNo?: string;
  linkedFiveSRedTagId?: string;
  linkedFiveSRedTagNo?: string;

  // Stage 4: Root Cause (5-Why) & Permanent Action
  why1?: string;
  why2?: string;
  why3?: string;
  why4?: string;
  rootCause5Why?: string;
  systematicPermanentAction?: string;
  targetDate: string;
  standardizationUpdates?: {
    sopUpdated: boolean;
    pfmeaUpdated: boolean;
    controlPlanUpdated: boolean;
    onePointLessonIssued: boolean;
  };

  // Stage 5: 3-Month Sustenance Tracking (Point kept OPEN till 3 months sustenance is achieved)
  sustenanceStartDate?: string;
  month1Check?: MonthSustenanceCheck;
  month2Check?: MonthSustenanceCheck;
  month3Check?: MonthSustenanceCheck;
  sustenanceAchieved?: boolean;

  // Closure Sign-Offs (Authorized only after 3-month sustenance achieved by QA Custodian)
  validationTrialShifts?: number;
  validationTrialResults?: string;
  closureDate?: string;
  closureEvidence?: string;
  approvedByQA?: string;
  approvedByProduction?: string;

  // Additive fields for Phase 8 integration
  allowedActions?: string[];
  containmentGapMinutes?: number;
  containmentWithinSla?: boolean;
  closedEarly?: boolean;
  earlyClosureReason?: string;
  rowVersion?: number;
  sustenanceCycle?: number;
  plantId?: string;
  lineId?: string;
  stationId?: string;
  modelId?: string;
  targetDepartmentId?: string;
  targetPersonId?: string;
  qaCustodianId?: string;

  // Audit trail
  stageHistory?: RedFlagStageAudit[];
  createdAt: string;
}

// User Profile & Roles from /api/redflags/me
export interface UserMe {
  userId: number;
  employeeId: string | null;
  label: string | null;
  department: string | null;
  roles: string[];
  isPlantHead: boolean;
  isQualityCustodian: boolean;
}

// Lookups types from /api/redflags/lookups
export interface StationLookup {
  id: string;
  name: string;
}

export interface LineLookup {
  id: string;
  name: string;
  stations: StationLookup[];
}

export interface PlantLookup {
  id: string;
  code: string;
  name: string;
  description: string;
  defaultQuarantineLocation: string;
  defaultQaCustodianId?: string | null;
  defaultQaCustodianLabel?: string | null;
  plantHeadId?: string | null;
  plantHeadLabel?: string | null;
  lines: LineLookup[];
}

export interface DepartmentLookup {
  id: string;
  code: string;
  name: string;
  canOriginate: boolean;
  canBeTarget: boolean;
  sortOrder: number;
}

export interface ProductModelLookup {
  id: string;
  name: string;
}

export interface EmployeeLookup {
  id: string;
  label: string;
  department: string;
}

export interface RedFlagConfigLookup {
  containmentSlaMinutes: number;
  gapBucketMinutes: number;
  sustenanceCheckDays: number[];
  sustenanceAuditGraceDays: number;
  enforceSustenanceSchedule: boolean;
  defaultTargetDays: number;
  ppsrDefaultDays: number;
  redTagDisposalDays: number;
  formNumber: string;
  formRevision: string;
  standardReference: string;
  maxPhotoMb: number;
  governanceRules: string[];
}

export interface EnumChoice {
  value: string;
  label: string;
}

export interface LookupsResponse {
  plants: PlantLookup[];
  models: ProductModelLookup[];
  departments: DepartmentLookup[];
  employees: EmployeeLookup[];
  enums: {
    redFlagType: EnumChoice[];
    severity: EnumChoice[];
    category5M: EnumChoice[];
    status: EnumChoice[];
    containmentStatus: EnumChoice[];
    qaCustodianStatus: EnumChoice[];
    repetitive: EnumChoice[];
    checkStatus: EnumChoice[];
    escalationModule: EnumChoice[];
  };
  config: RedFlagConfigLookup;
}

// Analytics Models from /api/redflags/analytics/
export interface RedFlagDashboardAnalytics {
  kpis: {
    total: number;
    openCount: number;
    unresolvedCount: number;
    containedCount: number;
    inProgressCount: number;
    underSustenanceCount: number;
    closedCount: number;
    closedSustainedCount: number;
    criticalCount: number;
    stage1PendingTarget: number;
    stage2PendingQuality: number;
    containmentVerifiedCount: number;
    containmentRatePct: number;
    linkedPpsrCount: number;
    linkedKaizenCount: number;
    linkedFiveSRedTagCount: number;
  };
  quarantine: {
    suspectQtyQuarantined: number;
    sortingQtyInspected: number;
    sortingQtyOk: number;
    sortingQtyRejected: number;
  };
  timeGap: {
    avgMinutes: number;
    completedCount: number;
    slaMinutes: number;
    slaCompliancePct: number;
    buckets: { label: string; count: number }[] | {
      under30m?: number;
      from30to60m?: number;
      from60to120m?: number;
      over120m?: number;
      pending?: number;
      [key: string]: number | undefined;
    };
  };
  pareto5M: { category: string; count: number; pct: number; cumulativePct: number }[];
  matrix: { originatingDept: string; targetDept: string; count: number }[];
  topDefects: { subType: string; count: number }[];
  targetPeople: { name: string; dept: string; open: number; contained: number; closed: number; total: number }[];
  stationHotspots: { plant: string; line: string; station: string; count: number }[];
}

export interface RedFlagExecutiveAnalytics {
  scorecard: {
    total: number;
    open: number;
    underSustenance: number;
    sustainedAndClosed: number;
    containmentSlaCompliancePct: number;
    avgContainmentGapHours: number;
  };
  governance: {
    rule1Label: string;
    rule1Status: string;
    rule2Label: string;
    rule2Status: string;
    rule3Label: string;
    rule3Status: string;
  };
  topRecurringDefects: { subType: string; count: number }[];
  hotspotStations: { station: string; line: string; count: number }[];
}

export interface RedFlagSummaryAnalytics {
  total: number;
  open: number;
  contained: number;
  inProgress: number;
  underSustenance: number;
  closed: number;
  critical: number;
  slaBreachedCount: number;
}

export interface FiveSChecklistItem {
  id: string;
  templateId?: string | null;
  pillar: '1S-Sort' | '2S-SetInOrder' | '3S-Shine' | '4S-Standardize' | '5S-Sustain';
  checkpoint: string;
  criteria: string;
  standard: string;
  weight?: number;
  score: number; // 1 to 5
  findingNotes?: string;
  photoUrl?: string;
}

export interface FiveSActionAuditLog {
  id: string;
  actionId: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string | null;
  changedByUserId: string | null;
  changedBy: string;
  changedByRole: string;
  changes: Record<string, { from: unknown; to: unknown }>;
  notes: string;
  changedAt: string;
}

export interface FiveSActionItem {
  id: string;
  actionNo?: string;
  auditId?: string;
  auditItemId?: string | null;
  checkpointId?: string | null;
  pillar: '1S' | '2S' | '3S' | '4S' | '5S';
  findingDescription: string;
  rootCause?: string;
  correctiveAction: string;
  area: string;
  assignedTo: string;
  targetDate: string;
  completedDate?: string;
  status: 'Open' | 'In Progress' | 'Verified Closed';
  slaDueDays?: number;
  inProgressAt?: string | null;
  verifiedByUserId?: string | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  verificationNotes?: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  isOverdue?: boolean;
  overdueDays?: number;
  daysUntilDue?: number | null;
  slaStatus?: 'Overdue' | 'Due Soon' | 'On Track' | 'On Time' | 'Closed Late';
  linkedKaizenSrNo?: string | null;
  auditTrail?: FiveSActionAuditLog[];
  photoBefore?: string;
  photoAfter?: string;
  linkedKaizenId?: string;
  createdAt: string;
}

export interface FiveSRedTag {
  id: string;
  tagNo: string;
  dateTagged: string;
  taggedBy: string;
  itemDescription: string;
  category: 'Raw Material' | 'WIP' | 'Tool / Jig / Fixture' | 'Machine Spare' | 'Defective Part' | 'Packaging / Pallet' | 'Documentation / Furniture';
  quantity: string;
  areaFound: string;
  holdingLocation?: string;
  daysAged?: number;
  isOverdue?: boolean;
  holdingLimitDays?: number;
  reason: 'Defective / Damaged' | 'Obsolete / Expired' | 'Surplus / Excess Stock' | 'Unidentified' | 'No longer in use' | 'Scrap';
  estimatedValueInr?: number;
  actionRecommended: 'Scrap' | 'Return to Supplier' | 'Relocate to Red Tag Area' | 'Transfer to other Dept' | 'Sell / Salvage' | 'Repair / Re-machine';
  dispositionDeadline: string;
  dispositionApprovedBy?: string;
  dispositionApprovedByUserId?: string | null;
  disposedDate?: string;
  dispositionNotes?: string;
  status: 'Tagged' | 'In Holding Area' | 'Approved for Disposal' | 'Disposed / Closed';
  photoUrl?: string;
  auditId?: string | null;
  sourceRedFlagId?: string | null;
  sourceRedFlagNo?: string | null;
  createdAt: string;
}

export interface FiveSSocLog {
  id: string;
  socNo?: string;
  dateFound: string;
  plantId?: string | null;
  zoneId?: string | null;
  areaId?: string | null;
  machineOrArea: string;
  contaminantType: 'Oil Leak / Drip' | 'Coolant Mist' | 'Metal Chips / Swarf' | 'Dust / Powder' | 'Water / Condensate' | 'Pneumatic Exhaust';
  sourceDescription: string;
  countermeasurePlanned: string;
  owner: string;
  targetDate: string;
  status: 'Open' | 'In Progress' | 'Escalated' | 'Eliminated';
  isOverdue?: boolean;
  overdueDays?: number;
  inProgressAt?: string | null;
  eliminatedDate?: string;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  verificationNotes?: string;
  escalatedAt?: string | null;
  escalatedBy?: string | null;
  escalationType?: string;
  linkedCapaId?: string | null;
  linkedCapaActionNo?: string | null;
  linkedKaizenId?: string | null;
  linkedKaizenSrNo?: string | null;
  photoUrl?: string;
  createdAt: string;
}

export interface FiveSGembaTemplateItem {
  id: string;
  sortOrder: number;
  pillar: string;
  task: string;
  detail: string;
  isActive: boolean;
  updatedByUserId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface FiveSGembaCheckedItem {
  templateId: string;
  task: string;
  checked: boolean;
  notes?: string;
}

export interface FiveSGembaSignoff {
  id: string;
  signoffNo: string;
  signoffDate: string;
  shift: string;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  zoneName: string;
  areaName: string;
  operatorUserId: string | null;
  operatorName: string;
  itemsChecked: FiveSGembaCheckedItem[];
  allItemsChecked: boolean;
  checkedCount: number;
  totalItemsCount: number;
  notes: string;
  status: 'Pending Co-Sign' | 'Co-Signed';
  signedOffAt: string;
  supervisorUserId: string | null;
  supervisorName: string;
  supervisorCosignedAt: string | null;
  supervisorNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface MissedGembaReport {
  window: {
    dateFrom: string;
    dateTo: string;
    days: number;
    zonesCount: number;
    shifts: string[];
  };
  summary: {
    expectedSlots: number;
    submittedSlots: number;
    cosignedSlots: number;
    pendingCosignSlots: number;
    missedCount: number;
    compliancePct: number;
    verifiedCompliancePct: number;
  };
  byZone: Array<{
    zoneId: string;
    zoneCode: string;
    zoneName: string;
    plantId: string;
    minifactory: string;
    expectedSlots: number;
    submittedSlots: number;
    cosignedSlots: number;
    pendingCosignSlots: number;
    missedSlots: number;
    compliancePct: number;
    missedShifts: string[];
  }>;
  byShift: Array<{
    shift: string;
    expectedSlots: number;
    submittedSlots: number;
    cosignedSlots: number;
    pendingCosignSlots: number;
    missedSlots: number;
    compliancePct: number;
    missedZoneIds: string[];
    missedZones: string[];
  }>;
  missedSlots: Array<{
    date: string;
    zoneId: string;
    zoneCode: string;
    zoneName: string;
    plantId: string;
    minifactory: string;
    shift: string;
  }>;
}

export interface FiveSStandardItem {
  id: string;
  category: 'color' | 'shadowboard' | 'visualcontrol' | 'opl';
  code: string;
  pillar: string;
  title: string;
  subtitle: string;
  summary: string;
  rule: string;
  colorHex: string;
  visualMeta: Record<string, any>;
  sortOrder: number;
  isActive: boolean;
}

export interface FiveSDashboardData {
  hasAuditData: boolean;
  plantIndex: number;
  grade: string;
  status: string;
  maturity: {
    levelNumber: number;
    level: string;
    scoreRange: string;
    desc: string;
  } | null;
  totalAudits: number;
  lockedAudits: number;
  benchmarkScore: number;
  pillarAverages: {
    sort: number;
    setInOrder: number;
    shine: number;
    standardize: number;
    sustain: number;
  };
  strongestPillar: { key: string; label: string; score: number } | null;
  focusPillar: { key: string; label: string; score: number } | null;
  counts: {
    totalAudits: number;
    lockedAudits: number;
    totalRedTags: number;
    openRedTags: number;
    overdueRedTags: number;
    totalActions: number;
    openActions: number;
    closedActions: number;
    overdueActions: number;
    totalSocs: number;
    activeSocs: number;
    overdueSocs: number;
    escalatedSocs: number;
    totalGembaSignoffs: number;
    pendingGembaCosigns: number;
    totalKaizens: number;
    fiveSKaizensCount: number;
  };
  trend: Array<{
    month: string;
    monthLabel: string;
    auditCount: number;
    avgScore: number;
    grade: string;
    sortScore: number;
    setInOrderScore: number;
    shineScore: number;
    standardizeScore: number;
    sustainScore: number;
  }>;
  zoneScorecards: Array<{
    zoneKey: string;
    zoneId: string | null;
    zoneName: string;
    areaName: string;
    plantId: string | null;
    auditCount: number;
    avgScore: number;
    latestScore: number;
    grade: string;
    status: string;
    latestAuditDate: string;
    latestAuditId: string;
    latestAuditNo: string;
    auditor: string;
  }>;
}

export interface FiveSRadarData {
  query: {
    area: string;
    areaId: string | null;
    zoneId: string | null;
    plantId: string | null;
  };
  hasData: boolean;
  auditCount: number;
  matchedAreas: string[];
  latestAuditId: string | null;
  latestAuditNo: string | null;
  latestAuditDate: string | null;
  benchmarkScore: number;
  areaScores: {
    sort: number;
    setInOrder: number;
    shine: number;
    standardize: number;
    sustain: number;
    totalScore: number;
    grade: string;
  };
  plantAverage: {
    sort: number;
    setInOrder: number;
    shine: number;
    standardize: number;
    sustain: number;
    totalScore: number;
    grade: string;
  };
  strongestPillar: { key: string; label: string; score: number } | null;
  focusPillar: { key: string; label: string; score: number } | null;
}

export interface FiveSLeaderboardZoneEntry {
  rank: number;
  zoneKey: string;
  zoneId: string | null;
  zoneCode: string;
  zoneName: string;
  areaName: string;
  plantId: string | null;
  minifactory: string;
  score: number;
  grade: string;
  status: string;
  maturity: {
    levelNumber: number;
    level: string;
    scoreRange: string;
    desc: string;
  };
  streakMonths: number;
  isChampion: boolean;
  openCapasCount: number;
  openRedTagsCount: number;
  auditsCount: number;
  leadAuditor: string;
  latestAuditDate: string;
  latestAuditId: string;
  latestAuditNo: string;
}

export interface FiveSLeaderboardData {
  selectedMonth: string;
  selectedMonthLabel: string;
  availableMonths: Array<{ month: string; label: string }>;
  totalZonesRanked: number;
  champion: FiveSLeaderboardZoneEntry | null;
  rankings: FiveSLeaderboardZoneEntry[];
  maturityLadder: Array<{
    levelNumber: number;
    level: string;
    desc: string;
    scoreRange: string;
  }>;
}

export interface FiveSPresentationData {
  generatedAt: string;
  filter: {
    plantId: string | null;
    month: string;
    monthLabel: string;
  };
  scorecard: {
    plantIndex: number;
    grade: string;
    status: string;
    maturity: FiveSDashboardData['maturity'];
    hasAuditData: boolean;
    totalAudits: number;
    lockedAudits: number;
    pillarAverages: FiveSDashboardData['pillarAverages'];
    strongestPillar: FiveSDashboardData['strongestPillar'];
    focusPillar: FiveSDashboardData['focusPillar'];
  };
  operationalCounts: FiveSDashboardData['counts'];
  championship: {
    selectedMonth: string;
    selectedMonthLabel: string;
    champion: FiveSLeaderboardZoneEntry | null;
    topZones: FiveSLeaderboardZoneEntry[];
  };
  trend: FiveSDashboardData['trend'];
}

export interface FiveSChecklistScoreSuggestions {
  resolvedLocation: {
    plantId: string | null;
    zoneId: string | null;
    areaId: string | null;
    areaName: string;
    zoneName: string;
  };
  suggestions: {
    '5s-2': {
      checkpointId: '5s-2';
      suggestedScore: number;
      scope: string;
      rationale: string;
      metrics: {
        totalCapas: number;
        closedCapas: number;
        openCapas: number;
        overdueCapas: number;
        closureRatePct: number;
      };
    };
    '5s-4': {
      checkpointId: '5s-4';
      suggestedScore: number;
      scope: string;
      rationale: string;
      metrics: {
        recent30dCount: number;
        totalCount: number;
        approvedCount: number;
      };
    };
  };
}

export interface FiveSNotificationItem {
  id: string;
  eventType: string;
  entityType: string;
  entityId: string;
  entityRef: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  recipientRole: string;
  deliveryChannel: string;
  deliveryStatus: string;
  createdAt: string;
}

export interface FiveSAudit {
  id: string;
  auditNo?: string;
  auditDate: string;
  area: string;
  plantZone?: string;
  auditor: string;
  shift?: 'Shift 1' | 'Shift 2' | 'Shift 3' | 'General Shift';
  auditType?: 'Daily Gemba' | 'Weekly Area Audit' | 'Monthly Cross-Plant Audit';
  sortScore: number;       // 1-5
  setInOrderScore: number; // 1-5
  shineScore: number;      // 1-5
  standardizeScore: number;// 1-5
  sustainScore: number;    // 1-5
  totalScore: number;      // average percentage (0-100)
  grade?: 'A+' | 'A' | 'B' | 'C';
  remarks: string;
  status: 'Excellent' | 'Good' | 'Needs Improvement';
  reviewStatus?: 'Submitted' | 'Reviewed' | 'Locked';
  isLocked?: boolean;
  reviewedBy?: string;
  reviewedAt?: string | null;
  reviewNotes?: string;
  checklist?: FiveSChecklistItem[];
  strengths?: string[];
  opportunities?: string[];
  actionItems?: FiveSActionItem[];
  linkedCapas?: FiveSActionItem[];
  photoBefore?: string;
  photoAfter?: string;
  createdAt: string;
}

export interface SafetyIncident {
  id: string;
  incidentDate: string;
  type: 'Unsafe Act' | 'Unsafe Condition' | 'Near Miss' | 'Minor Injury';
  area: string;
  description: string;
  reportedBy: string;
  immediateAction: string;
  status: 'Open' | 'Closed';
  targetDate: string;
  closedDate: string;
  createdAt: string;
}

export interface PpsrReport {
  id: string;
  ppsrNo: string;
  title: string;
  problemStatement: string;
  rootCauseAnalysis: string; // fallback string
  containmentAction: string; // fallback string
  permanentCorrectiveAction: string; // fallback string
  validationCheck: string; // fallback string
  status: 'Open' | 'In-Progress' | 'Closed';
  targetDate: string;
  leadOwner: string;
  createdAt: string;

  // Expanded BE detailed fields
  projectLeader?: string;
  teamMembers?: string;
  plant?: string;
  lineStation?: string;
  productComponent?: string;
  amountDefects?: string;
  discoveredOn?: string;
  discoveredBy?: string;
  repeatCase?: 'yes' | 'no';
  sketchPhoto?: string;
  initialEvidenceType?: 'data' | 'photo' | 'both';
  initialDefectTrendData?: Array<{ date: string; defectsCount: number; stage?: string }>;

  factsAnalysis?: {
    whatIs: string; whatIsNot: string;
    whereIs: string; whereIsNot: string;
    howIs: string; howIsNot: string;
    whenIs: string; whenIsNot: string;
  };

  containmentActionsList?: Array<{
    no: number;
    action: string;
    responsible: string;
    date: string;
    status: 'planned' | 'in-progress' | 'implemented' | 'proven';
  }>;

  ishikawa?: {
    man: string[];
    machine: string[];
    material: string[];
    methods: string[];
    milieu: string[];
    measurement: string[];
  };

  causeLocalizationApproach?: 'fishbone' | 'psq' | 'both';
  psqTreeData?: PsqTreeData;

  fiveWhysList?: {
    column1: string[];
    column2: string[];
    column3: string[];
  };

  correctiveActionsList?: Array<{
    no: number;
    measure: string;
    responsible: string;
    deadline: string;
    status: 'planned' | 'in-progress' | 'completed' | 'proven';
  }>;

  effectivenessEvidence?: string;
  effectivenessChartData?: Array<{ name: string; value: number }>;
  evidenceType?: 'data' | 'photo' | 'both';
  defectTrendData?: Array<{ date: string; defectsCount: number; stage?: string }>;

  standardizationList?: Array<{
    no: number;
    measure: string;
    responsible: string;
    date: string;
    status: 'planned' | 'in-progress' | 'completed' | 'proven';
  }>;

  readAcrossList?: Array<{
    no: number;
    proposal: string;
    responsible: string;
    deadline: string;
  }>;
  readAcrossExplanation?: string;

  completionSignatures?: {
    projectLeader: string;
    steeringCommittee: string;
    completedOn: string;
  };

  // Meeting spreadsheet review fields
  jiraNumber?: string;
  week?: string;
  coach?: string;
  cft?: string;
  stdStatusMF?: string;
  stdDate?: string;
  effDaysStd?: number;
  responsibility?: string;
  ppsrEndDate?: string;
  effDaysClosePpsr?: number;
  prodQtyBefore?: number;
  rejectedQtyBefore?: number;
  pctBefore?: number;
  prodQtyAfter?: number;
  rejectedQtyAfter?: number;
  pctAfter?: number;
  effectivityText?: string;
  custDemandQtyMonth?: number;
  custDemandQtyAnnum?: number;
  qtyMonthBeforeRejPct?: number;
  qtyMonthAfterRejPct?: number;
  qtyMonthSavedRejPct?: number;
  perSetRejectionCost?: number;
  costSavePerMonth?: number;
  costSavePerAnnum?: number;
  remarks?: string;

  // Committee Presentation & Review Feedback
  presentationFeedback?: PpsrCommitteeFeedback[];
  committeeDecision?: 'Approved' | 'Re-work Needed' | 'In Review';
  committeeDecisionDate?: string;
}

export interface PpsrCommitteeFeedback {
  id: string;
  stepNumber: number; // 1-8
  stepTitle: string;
  reviewerName: string;
  feedbackType: 'revision_needed' | 'clarification' | 'approved' | 'general';
  comment: string;
  createdAt: string;
  resolved?: boolean;
}

export interface PpsrMeetingLog {
  id: string;
  meetingDate: string;
  chairperson: string;
  attendees: string;
  keyDiscussionPoints: string;
  discussedPpsrIds: string[]; // IDs of PPSRs reviewed in this session
  nextReviewDate: string;
  createdAt: string;
}

export type PsqNodeStatus = 'active' | 'eliminated' | 'target' | 'pending';

export interface PsqTreeNode {
  id: string;
  title: string;
  label?: string; // e.g. "ΔM", "ΔP", "Parts", "Assembly process"
  status: PsqNodeStatus; // 'eliminated' -> shows diagonal strike-through slash & shaded box; 'target' -> highlighted Red X; 'active' -> active branch
  explanation?: string; // reason for elimination or observation
  children?: PsqTreeNode[];
}

export interface PsqChildPartSwapItem {
  id: string;
  partName: string;
  wowInBobValue: string;
  wowInBobResult: 'BOB' | 'WOW' | '';
  bobInWowValue: string;
  bobInWowResult: 'BOB' | 'WOW' | '';
  isDefective: boolean;
  status: 'eliminated' | 'target' | 'pending';
  notes?: string;
}

export interface PsqComponentSearchData {
  productName?: string;
  productNumber?: string;
  customerName?: string;
  testResultSpecification?: string;

  // Stage 0: Measurement System (ΔM vs ΔP)
  stage0: {
    bobOriginal: string;
    wowOriginal: string;
    bobRepeat1: string;
    wowRepeat1: string;
    bobRepeat2: string;
    wowRepeat2: string;
    bobRepeat3: string;
    wowRepeat3: string;
    measurementGood: boolean;
    deltaMStatus: 'eliminated' | 'target' | 'pending';
    deltaPStatus: 'active' | 'eliminated' | 'pending';
    notes?: string;
  };

  // Stage 1: Disassembly & Re-assembly of BOB & WOW parts (Process vs Product)
  stage1: {
    bobRepeat1: string;
    wowRepeat1: string;
    bobRepeat2: string;
    wowRepeat2: string;
    bobRepeat3: string;
    wowRepeat3: string;
    processGood: boolean;
    assemblyProcessStatus: 'eliminated' | 'target' | 'pending';
    partsStatus: 'active' | 'eliminated' | 'pending';
    notes?: string;
  };

  // Stage 2: Swapping Individual Child Parts in BOB & WOW Product
  stage2: {
    childParts: PsqChildPartSwapItem[];
    contributingPartName?: string;
    notes?: string;
  };

  activeStage?: 0 | 1 | 2;
}

export interface PsqTreeData {
  projectStatement?: string;
  bigXTarget?: string;
  ftqRejectionRate?: string;
  estimatedCost?: string;
  treeType?: 'psq_standard' | 'delta_m_delta_p' | 'swap_analysis';
  rootNodes?: PsqTreeNode[];
  swapData?: PsqComponentSearchData;
}

export type UserPersona = 'operator' | 'committee' | 'manager';


