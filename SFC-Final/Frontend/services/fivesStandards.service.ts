import * as fivesStandardsRepo from '../repos/fivesStandards.repo';

export async function listStandards(options?: {
  category?: string;
  includeInactive?: boolean;
}) {
  const items = await fivesStandardsRepo.listStandards(options);
  return {
    items,
    grouped: {
      colors: items.filter((i) => i.category === 'color'),
      shadowboards: items.filter((i) => i.category === 'shadowboard'),
      visualcontrols: items.filter((i) => i.category === 'visualcontrol'),
      opl: items.filter((i) => i.category === 'opl'),
    },
    total: items.length,
  };
}
