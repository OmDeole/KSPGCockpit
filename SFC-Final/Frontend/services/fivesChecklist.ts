export type FiveSPillar =
  | '1S-Sort'
  | '2S-SetInOrder'
  | '3S-Shine'
  | '4S-Standardize'
  | '5S-Sustain';

export interface ChecklistTemplateItem {
  id: string;
  pillar: FiveSPillar;
  checkpoint: string;
  criteria: string;
  standard: string;
  weight?: number;
}

export interface ChecklistScoreItem extends ChecklistTemplateItem {
  score: number;
  findingNotes?: string;
  photoUrl?: string | null;
}

export const DEFAULT_25_CHECKPOINTS: ChecklistTemplateItem[] = [
  // 1S - Sort (Seiri)
  { id: '1s-1', pillar: '1S-Sort', checkpoint: 'Workstation Clutter & Gangways', criteria: 'No unneeded tools, excess stock, or scrap on floor/aisles', standard: '100% clear gangways, zero idle clutter' },
  { id: '1s-2', pillar: '1S-Sort', checkpoint: 'Red Tag Holding Area', criteria: 'Unwanted items tagged with 5S Red Tag, aging tracked (<15d)', standard: 'Active red tag register, no unapproved aged items' },
  { id: '1s-3', pillar: '1S-Sort', checkpoint: 'WIP & Material Limits', criteria: 'Raw material & in-process inventory within marked max limits', standard: 'Max 1 shift WIP, no overflowing bins' },
  { id: '1s-4', pillar: '1S-Sort', checkpoint: 'Defect & Scrap Segregation', criteria: 'Rejects and scrap physically separated in red quarantine bins', standard: 'Quarantine clearly locked or distinct from good parts' },
  { id: '1s-5', pillar: '1S-Sort', checkpoint: 'Obsolete Documentation', criteria: 'Old drawings, obsolete SOPs, and expired forms discarded', standard: 'Only current revision documents displayed' },

  // 2S - Set In Order (Seiton)
  { id: '2s-1', pillar: '2S-SetInOrder', checkpoint: 'Tool Shadow Boards', criteria: 'All hand tools, gauges, and jigs have marked silhouette slots', standard: 'Color shadow board, missing tools instantly visible' },
  { id: '2s-2', pillar: '2S-SetInOrder', checkpoint: 'Floor Demarcation Lines', criteria: 'Yellow aisles, green walkways, red danger zones clearly painted', standard: 'Lines crisp, no faded paint, clear boundaries' },
  { id: '2s-3', pillar: '2S-SetInOrder', checkpoint: 'Kanban Part Address System', criteria: 'Aisle-Rack-Shelf-Bin labels on every storage location', standard: 'Anyone can locate part within 30 seconds' },
  { id: '2s-4', pillar: '2S-SetInOrder', checkpoint: 'Ergonomic Tool Reach', criteria: 'Frequently used tools within primary reach zone (arm\'s length)', standard: 'Zero excessive bending, stretching, or walking' },
  { id: '2s-5', pillar: '2S-SetInOrder', checkpoint: 'Safety Gear Access', criteria: 'Fire extinguishers, eyewash & electric panels unobstructed 1m', standard: 'Zero obstacles in front of emergency utilities' },

  // 3S - Shine & Inspect (Seiso)
  { id: '3s-1', pillar: '3S-Shine', checkpoint: 'Machine Cleaning & Viewing', criteria: 'Machine frames, slides, guards, windows free of oil/dust', standard: 'Wiped clean every shift, clear visibility' },
  { id: '3s-2', pillar: '3S-Shine', checkpoint: 'Floor Cleanliness & Leaks', criteria: 'Floors dry and clean, zero oil drips, coolant or grease puddles', standard: 'Zero slip hazards, pristine epoxy shine' },
  { id: '3s-3', pillar: '3S-Shine', checkpoint: 'Source of Contamination (SOC)', criteria: 'Leaks and chip dispersal controlled at source with deflectors', standard: 'Active SOC mitigation program in place' },
  { id: '3s-4', pillar: '3S-Shine', checkpoint: '5S Cleaning Station', criteria: 'Brooms, wipers, degreasers stored neatly in dedicated racks', standard: 'Color-coded cleaning tools in shadow rack' },
  { id: '3s-5', pillar: '3S-Shine', checkpoint: 'Daily 5-Min Cleaning Routine', criteria: 'Operators perform shift-end 5-min clean-to-inspect routine', standard: 'Daily 5S checklist signed by operator & supervisor' },

  // 4S - Standardize (Seiketsu)
  { id: '4s-1', pillar: '4S-Standardize', checkpoint: 'Visual Controls on Gauges', criteria: 'Operating range green stickers and red danger zones on dials', standard: 'Pressure/temp abnormalities detectable from 2m away' },
  { id: '4s-2', pillar: '4S-Standardize', checkpoint: 'Bolt Torque Match-Marking', criteria: 'Torque seal witness lines on all critical bolts & union joints', standard: 'Loosened fasteners visible at a glance' },
  { id: '4s-3', pillar: '4S-Standardize', checkpoint: 'Pipe Flow & Rotation Arrows', criteria: 'Pneumatics, water & oil lines color-coded with flow arrows', standard: 'Full compliance with ISO/ASME pipe standards' },
  { id: '4s-4', pillar: '4S-Standardize', checkpoint: 'OPL & Visual Work Standards', criteria: 'One-Point Lessons (OPLs) and visual standard cards displayed', standard: 'Laminated, clear font, updated revision dates' },
  { id: '4s-5', pillar: '4S-Standardize', checkpoint: '5S Responsibility Zone Map', criteria: 'Every square meter has an assigned operator owner & champion', standard: 'Zone chart posted with photos of area custodians' },

  // 5S - Sustain (Shitsuke)
  { id: '5s-1', pillar: '5S-Sustain', checkpoint: 'Audit Frequency Adherence', criteria: 'Gemba walks and weekly audits completed as per schedule', standard: '100% adherence to planned audit calendar' },
  { id: '5s-2', pillar: '5S-Sustain', checkpoint: 'CAPA Action Item Closure', criteria: 'Prior audit non-conformities resolved within target deadlines', standard: 'Zero overdue CAPA action items' },
  { id: '5s-3', pillar: '5S-Sustain', checkpoint: 'Self-Discipline & PPE Adherence', criteria: 'Team wears standard PPE and returns tools without reminder', standard: 'Habitual compliance across all operators' },
  { id: '5s-4', pillar: '5S-Sustain', checkpoint: '5S Kaizen Culture', criteria: 'Shopfloor operators actively propose 5S improvements', standard: 'At least 1 5S Kaizen logged per zone per month' },
  { id: '5s-5', pillar: '5S-Sustain', checkpoint: 'Visual 5S Dashboard Board', criteria: 'Radar chart, audit scores, and zone champions displayed', standard: 'Weekly board updates visible to whole team' },
];

export function generate5SChecklist(scores: {
  s1: number[];
  s2: number[];
  s3: number[];
  s4: number[];
  s5: number[];
}): ChecklistScoreItem[] {
  const byPillar: Record<FiveSPillar, number[]> = {
    '1S-Sort': scores.s1,
    '2S-SetInOrder': scores.s2,
    '3S-Shine': scores.s3,
    '4S-Standardize': scores.s4,
    '5S-Sustain': scores.s5,
  };
  const counters: Record<FiveSPillar, number> = {
    '1S-Sort': 0,
    '2S-SetInOrder': 0,
    '3S-Shine': 0,
    '4S-Standardize': 0,
    '5S-Sustain': 0,
  };

  return DEFAULT_25_CHECKPOINTS.map((cp) => {
    const idx = counters[cp.pillar]++;
    const score = byPillar[cp.pillar][idx] ?? 4;
    return {
      ...cp,
      score,
      findingNotes: '',
    };
  });
}

export function computeFiveSScores(input: {
  sortScore?: number;
  setInOrderScore?: number;
  shineScore?: number;
  standardizeScore?: number;
  sustainScore?: number;
  checklist?: ChecklistScoreItem[];
}) {
  const itemWeight = (item: ChecklistScoreItem): number => {
    const w = Number(item.weight ?? 1);
    return Number.isFinite(w) && w > 0 ? w : 1;
  };

  const avgFor = (pillar: FiveSPillar, fallback?: number): number => {
    if (input.checklist && input.checklist.length > 0) {
      const items = input.checklist.filter((i) => i.pillar === pillar);
      if (items.length > 0) {
        const weightedSum = items.reduce((acc, i) => acc + i.score * itemWeight(i), 0);
        const totalW = items.reduce((acc, i) => acc + itemWeight(i), 0);
        return totalW > 0 ? Number((weightedSum / totalW).toFixed(2)) : 0;
      }
      return 0;
    }
    return Number((fallback ?? 4).toFixed(2));
  };

  const sortScore = avgFor('1S-Sort', input.sortScore);
  const setInOrderScore = avgFor('2S-SetInOrder', input.setInOrderScore);
  const shineScore = avgFor('3S-Shine', input.shineScore);
  const standardizeScore = avgFor('4S-Standardize', input.standardizeScore);
  const sustainScore = avgFor('5S-Sustain', input.sustainScore);

  let totalScore: number;
  if (input.checklist && input.checklist.length > 0) {
    const weightedSum = input.checklist.reduce(
      (acc, i) => acc + i.score * itemWeight(i),
      0
    );
    const maxWeighted = input.checklist.reduce(
      (acc, i) => acc + 5 * itemWeight(i),
      0
    );
    totalScore = maxWeighted > 0 ? Math.round((weightedSum / maxWeighted) * 100) : 0;
  } else {
    const sum =
      sortScore + setInOrderScore + shineScore + standardizeScore + sustainScore;
    totalScore = Math.round((sum / 25) * 100);
  }

  let grade: 'A+' | 'A' | 'B' | 'C' = 'C';
  let status: 'Excellent' | 'Good' | 'Needs Improvement' = 'Needs Improvement';
  if (totalScore >= 90) {
    grade = 'A+';
    status = 'Excellent';
  } else if (totalScore >= 80) {
    grade = 'A';
    status = 'Excellent';
  } else if (totalScore >= 65) {
    grade = 'B';
    status = 'Good';
  }

  return {
    sortScore,
    setInOrderScore,
    shineScore,
    standardizeScore,
    sustainScore,
    totalScore,
    grade,
    status,
  };
}
