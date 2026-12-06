import { randomUUID } from 'crypto';
import type { UserRole } from '../db/schema';
import { ConflictError, NotFoundError } from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import * as capaRuleRepo from '../repos/capaRule.repo';

export async function listCapaRules(includeInactive = false) {
  return capaRuleRepo.listCapaRules(includeInactive);
}

export async function getCapaRuleById(id: string) {
  const rule = await capaRuleRepo.findCapaRuleById(id);
  if (!rule) {
    throw new NotFoundError(`CAPA rule "${id}" not found`);
  }
  return rule;
}

export async function createCapaRule(
  input: {
    id?: string;
    scoreValue: number;
    pillar?: string | null;
    priority: string;
    dueDays: number;
    defaultAssigneeRole?: UserRole;
    isActive?: boolean;
  },
  actor: AuthenticatedUser
) {
  const existing = await capaRuleRepo.listCapaRules(true);
  const id =
    input.id ||
    `capa-rule-${input.scoreValue}-${(input.pillar ?? 'all').toLowerCase()}-${randomUUID().slice(0, 6)}`;

  if (existing.some((r) => r.id === id)) {
    throw new ConflictError(`CAPA rule id "${id}" already exists`);
  }

  return capaRuleRepo.createCapaRule({
    id,
    scoreValue: input.scoreValue,
    pillar: input.pillar ?? null,
    priority: input.priority,
    dueDays: input.dueDays,
    defaultAssigneeRole: input.defaultAssigneeRole ?? 'Area Leader',
    isActive: input.isActive ?? true,
    updatedByUserId: actor.id,
  });
}

export async function updateCapaRule(
  id: string,
  input: {
    scoreValue?: number;
    pillar?: string | null;
    priority?: string;
    dueDays?: number;
    defaultAssigneeRole?: UserRole;
    isActive?: boolean;
  },
  actor: AuthenticatedUser
) {
  const existing = await capaRuleRepo.findCapaRuleById(id);
  if (!existing) {
    throw new NotFoundError(`CAPA rule "${id}" not found`);
  }

  const updated = await capaRuleRepo.updateCapaRule(id, {
    ...input,
    updatedByUserId: actor.id,
  });
  if (!updated) {
    throw new NotFoundError(`CAPA rule "${id}" not found`);
  }
  return updated;
}

/**
 * Resolves priority, SLA due days, and default assignee role for a low-scoring checkpoint (score <= 2).
 * Specific (scoreValue + pillar) rules take precedence over global (pillar = null) rules.
 */
export function resolveCapaRuleForFinding(
  rules: capaRuleRepo.FiveSCapaRuleDto[],
  scoreValue: number,
  pillarCode: string
): {
  priority: string;
  dueDays: number;
  defaultAssigneeRole: UserRole;
} {
  const activeRules = rules.filter((r) => r.isActive && r.scoreValue === scoreValue);
  const pillarMatch = activeRules.find(
    (r) => r.pillar !== null && r.pillar.toUpperCase() === pillarCode.toUpperCase()
  );
  if (pillarMatch) {
    return {
      priority: pillarMatch.priority,
      dueDays: pillarMatch.dueDays,
      defaultAssigneeRole: pillarMatch.defaultAssigneeRole,
    };
  }

  const globalMatch = activeRules.find((r) => r.pillar === null);
  if (globalMatch) {
    return {
      priority: globalMatch.priority,
      dueDays: globalMatch.dueDays,
      defaultAssigneeRole: globalMatch.defaultAssigneeRole,
    };
  }

  return {
    priority: scoreValue <= 1 ? 'Critical' : 'High',
    dueDays: scoreValue <= 1 ? 2 : 7,
    defaultAssigneeRole: 'Area Leader',
  };
}
