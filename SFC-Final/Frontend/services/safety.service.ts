import crypto from 'crypto';
import { NotFoundError } from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import * as safetyRepo from '../repos/safety.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';

export async function listSafetyIncidents() {
  return safetyRepo.listSafetyIncidents();
}

export async function createSafetyIncident(
  input: {
    incidentDate?: string;
    type: string;
    area: string;
    description: string;
    reportedBy?: string;
    immediateAction?: string;
    status?: string;
    targetDate?: string;
    closedDate?: string;
  },
  user: AuthenticatedUser
) {
  const incidentNo = await nextSequenceNumber('SF', new Date().getFullYear(), 3);
  return safetyRepo.createSafetyIncident({
    id: `sf-${crypto.randomUUID().slice(0, 12)}`,
    incidentNo,
    incidentDate:
      input.incidentDate || new Date().toISOString().split('T')[0],
    type: input.type,
    area: input.area,
    description: input.description,
    reportedBy: input.reportedBy || user.displayLabel,
    immediateAction: input.immediateAction || '',
    status: input.status || 'Open',
    targetDate: input.targetDate || '',
    closedDate: input.closedDate || '',
    createdByUserId: user.isServiceAccount ? null : user.id,
  });
}

export async function updateSafetyIncident(
  id: string,
  updates: Record<string, unknown>
) {
  const updated = await safetyRepo.updateSafetyIncident(id, updates);
  if (!updated) throw new NotFoundError('Safety Incident not found');
  return updated;
}
