import { randomUUID } from 'crypto';
import { ConflictError, NotFoundError } from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import * as templateRepo from '../repos/checklistTemplate.repo';

export async function listChecklistTemplates(query?: {
  includeInactive?: boolean;
  pillar?: string;
}) {
  return templateRepo.listTemplates(query);
}

export async function getChecklistTemplateById(id: string) {
  const item = await templateRepo.findTemplateById(id);
  if (!item) {
    throw new NotFoundError(`Checklist template item "${id}" not found`);
  }
  return item;
}

export async function createChecklistTemplate(
  input: {
    id?: string;
    sortOrder?: number;
    pillar: string;
    checkpoint: string;
    criteria: string;
    standard: string;
    weight?: number;
    isActive?: boolean;
  },
  actor: AuthenticatedUser
) {
  const existing = await templateRepo.listTemplates({ includeInactive: true });
  const id =
    input.id ||
    `${input.pillar.slice(0, 2).toLowerCase()}-${randomUUID().slice(0, 6)}`;

  if (existing.some((t) => t.id === id)) {
    throw new ConflictError(`Checklist template id "${id}" already exists`);
  }

  const maxSortOrder = existing.reduce(
    (max, item) => (item.sortOrder > max ? item.sortOrder : max),
    0
  );

  return templateRepo.createTemplate({
    id,
    sortOrder: input.sortOrder ?? maxSortOrder + 1,
    pillar: input.pillar,
    checkpoint: input.checkpoint,
    criteria: input.criteria,
    standard: input.standard,
    weight: input.weight ?? 1,
    isActive: input.isActive ?? true,
    updatedByUserId: actor.id,
  });
}

export async function updateChecklistTemplate(
  id: string,
  input: {
    sortOrder?: number;
    pillar?: string;
    checkpoint?: string;
    criteria?: string;
    standard?: string;
    weight?: number;
    isActive?: boolean;
  },
  actor: AuthenticatedUser
) {
  const existing = await templateRepo.findTemplateById(id);
  if (!existing) {
    throw new NotFoundError(`Checklist template item "${id}" not found`);
  }

  const updated = await templateRepo.updateTemplate(id, {
    ...input,
    updatedByUserId: actor.id,
  });
  if (!updated) {
    throw new NotFoundError(`Checklist template item "${id}" not found`);
  }
  return updated;
}

export async function deactivateChecklistTemplate(
  id: string,
  actor: AuthenticatedUser
) {
  const deactivated = await templateRepo.deactivateTemplate(id, actor.id);
  if (!deactivated) {
    throw new NotFoundError(`Checklist template item "${id}" not found`);
  }
  return deactivated;
}
