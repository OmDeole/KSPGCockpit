import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { BadRequestError, NotFoundError } from '../lib/errors';
import { config } from '../lib/config';
import type { AuthenticatedUser } from '../middleware/auth';
import { assertRole, MANAGEMENT_ROLES } from '../middleware/rbac';
import { resolvePhotoUrl } from '../storage/photoStorage';
import * as kaizenRepo from '../repos/kaizen.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';
import { resolveMasterLocation } from './masters.service';

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = config.GEMINI_API_KEY;
    if (!apiKey) {
      throw new BadRequestError(
        'GEMINI_API_KEY environment variable is not configured.'
      );
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

function normalizeBenefits(
  input: unknown
): { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean } {
  if (typeof input === 'string') {
    const lower = input.toLowerCase();
    return {
      p: lower.includes('productivity'),
      q: lower.includes('quality') || lower.includes('defect'),
      c: lower.includes('cost'),
      d: lower.includes('delivery'),
      s: lower.includes('safety'),
      m: lower.includes('morale'),
    };
  }
  const obj = (input || {}) as Record<string, unknown>;
  return {
    p: Boolean(obj.p),
    q: Boolean(obj.q),
    c: Boolean(obj.c),
    d: Boolean(obj.d),
    s: Boolean(obj.s),
    m: Boolean(obj.m),
  };
}

export async function listKaizens() {
  return kaizenRepo.listKaizens();
}

export async function getKaizenById(id: string) {
  const k = await kaizenRepo.findKaizenById(id);
  if (!k) throw new NotFoundError('Kaizen not found');
  return k;
}

export async function createKaizen(
  input: {
    month?: string;
    suggestionDate?: string;
    title: string;
    problemBefore?: string;
    counterMeasureAfter?: string;
    area?: string;
    minifactory?: string;
    location?: string;
    machine?: string;
    closingTargetDate?: string;
    implementedDate?: string;
    implementationDate?: string;
    costSave?: number;
    benefits?: unknown;
    ideaBy?: string;
    implementedBy?: string;
    preparedBy?: string;
    approvedBy?: string;
    verifiedBy?: string;
    teamMembers?: string;
    status?: string;
    classification?: string;
    remark?: string;
    photoBefore?: string | null;
    photoAfter?: string | null;
    result?: string;
    impactAssessment?: Record<string, unknown> | null;
    cftVotes?: Array<{ voterName: string; rank: 1 | 2 | 3 }> | null;
  },
  user: AuthenticatedUser
) {
  const status = input.status || 'Pending';
  if (status === 'Approved' || status === 'Good Point' || status === 'Rejected') {
    assertRole(user, MANAGEMENT_ROLES, 'create pre-approved or rejected Kaizens');
  }

  const location = await resolveMasterLocation({ area: input.area });
  const [photoBeforeUrl, photoAfterUrl] = await Promise.all([
    resolvePhotoUrl(input.photoBefore, 'kaizen', user.isServiceAccount ? null : user.id),
    resolvePhotoUrl(input.photoAfter, 'kaizen', user.isServiceAccount ? null : user.id),
  ]);

  const suggestionDate =
    input.suggestionDate || new Date().toISOString().split('T')[0];
  const year = Number(suggestionDate.slice(0, 4)) || new Date().getFullYear();
  const srNo = await nextSequenceNumber('KZ', year, 3);

  return kaizenRepo.createKaizen({
    id: `kz-${crypto.randomUUID().slice(0, 12)}`,
    srNo,
    month:
      input.month || new Date().toLocaleString('default', { month: 'long' }),
    suggestionDate,
    title: input.title,
    problemBefore: input.problemBefore || '',
    counterMeasureAfter: input.counterMeasureAfter || '',
    area: input.area || location.areaName || '',
    minifactory: input.minifactory || '',
    location: input.location || '',
    machine: input.machine || '',
    closingTargetDate: input.closingTargetDate || '',
    implementedDate: input.implementedDate || input.implementationDate || '',
    costSave: Math.round(Number(input.costSave) || 0),
    benefits: normalizeBenefits(input.benefits),
    ideaBy: input.ideaBy || input.teamMembers || user.displayLabel,
    implementedBy: input.implementedBy || '',
    preparedBy: input.preparedBy || user.fullName,
    approvedBy: input.approvedBy || '',
    verifiedBy: input.verifiedBy || '',
    status,
    classification: input.classification || 'Pending',
    remark: input.remark || '',
    photoBefore: photoBeforeUrl,
    photoAfter: photoAfterUrl,
    result: input.result || '',
    impactAssessment: input.impactAssessment ?? null,
    cftVotes: input.cftVotes ?? null,
    plantId: location.plantId,
    areaId: location.areaId,
    createdByUserId: user.isServiceAccount ? null : user.id,
  });
}

export async function updateKaizen(
  id: string,
  updates: Record<string, unknown>,
  user: AuthenticatedUser
) {
  const existing = await kaizenRepo.findKaizenById(id);
  if (!existing) throw new NotFoundError('Kaizen not found');

  if (
    updates.status !== undefined &&
    updates.status !== existing.status &&
    ['Approved', 'Good Point', 'Rejected'].includes(String(updates.status))
  ) {
    assertRole(user, MANAGEMENT_ROLES, 'approve or reject Kaizen sheets');
  }

  const patch: Record<string, unknown> = {};
  const scalarFields = [
    'month',
    'suggestionDate',
    'title',
    'problemBefore',
    'counterMeasureAfter',
    'area',
    'minifactory',
    'location',
    'machine',
    'closingTargetDate',
    'implementedDate',
    'ideaBy',
    'implementedBy',
    'preparedBy',
    'approvedBy',
    'verifiedBy',
    'status',
    'classification',
    'remark',
    'result',
    'impactAssessment',
    'cftVotes',
  ];

  for (const field of scalarFields) {
    if (updates[field] !== undefined) {
      patch[field] = updates[field];
    }
  }

  if (updates.costSave !== undefined) {
    patch.costSave = Math.round(Number(updates.costSave) || 0);
  }
  if (updates.benefits !== undefined) {
    patch.benefits = normalizeBenefits({
      ...existing.benefits,
      ...(typeof updates.benefits === 'object' ? updates.benefits : {}),
    });
  }
  if (updates.photoBefore !== undefined) {
    patch.photoBefore = await resolvePhotoUrl(
      updates.photoBefore as string | null,
      'kaizen',
      user.id
    );
  }
  if (updates.photoAfter !== undefined) {
    patch.photoAfter = await resolvePhotoUrl(
      updates.photoAfter as string | null,
      'kaizen',
      user.id
    );
  }

  return kaizenRepo.updateKaizen(id, patch);
}

export async function aiAssistKaizen(input: {
  title: string;
  problemBefore: string;
  counterMeasureAfter: string;
  area: string;
  minifactory: string;
}) {
  const ai = getGeminiClient();

  const systemInstruction = `You are a professional industrial Kaizen and Lean Manufacturing analysis agent, specialized in the Indian manufacturing sector (e.g., MSME and automotive plants in Pune, Chennai, Gurgaon, or Hosur).
Analyze the user's logged draft improvement details and return a structured JSON response containing:
1. "refinedTitle": A highly polished, short, professional technical title for the Kaizen sheet.
2. "p_reason", "q_reason", "c_reason", "d_reason", "s_reason", "m_reason": Short explanations of how Productivity, Quality, Cost, Delivery, Safety, and Morale are affected (or null if not affected).
3. "benefits": An object of booleans {p: boolean, q: boolean, c: boolean, d: boolean, s: boolean, m: boolean} indicating which elements are positively affected.
4. "estimatedAnnualCostSavings": An estimated annualized cost saving in Indian Rupees (INR) (number, e.g., 75000) based on realistic Indian manufacturing logic. If it is purely safety/morale with no clear direct cost calculation, estimate 0 but write a strong justification.
5. "savingsJustification": A short, scannable, logical one-sentence explanation of how the INR cost savings estimation was calculated.
6. "suggestedResultSummary": A professional draft summarizing the expected results of the implementation.

Return strictly raw JSON format matching this schema without any markdown wrapper (no backticks).`;

  const userPrompt = `Draft Improvement Details:
- Input Title: ${input.title || 'Not specified'}
- Problem/Before Status: ${input.problemBefore || 'Not specified'}
- Counter Measure/After Improvement: ${input.counterMeasureAfter || 'Not specified'}
- Area: ${input.area || 'Not specified'}
- Minifactory: ${input.minifactory || 'Not specified'}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          refinedTitle: { type: Type.STRING },
          benefits: {
            type: Type.OBJECT,
            properties: {
              p: { type: Type.BOOLEAN },
              q: { type: Type.BOOLEAN },
              c: { type: Type.BOOLEAN },
              d: { type: Type.BOOLEAN },
              s: { type: Type.BOOLEAN },
              m: { type: Type.BOOLEAN },
            },
            required: ['p', 'q', 'c', 'd', 's', 'm'],
          },
          p_reason: { type: Type.STRING },
          q_reason: { type: Type.STRING },
          c_reason: { type: Type.STRING },
          d_reason: { type: Type.STRING },
          s_reason: { type: Type.STRING },
          m_reason: { type: Type.STRING },
          estimatedAnnualCostSavings: { type: Type.INTEGER },
          savingsJustification: { type: Type.STRING },
          suggestedResultSummary: { type: Type.STRING },
        },
        required: [
          'refinedTitle',
          'benefits',
          'estimatedAnnualCostSavings',
          'savingsJustification',
          'suggestedResultSummary',
        ],
      },
    },
  });

  const aiText = response.text || '{}';
  return JSON.parse(aiText.trim());
}

export async function listImpactActions() {
  return kaizenRepo.listImpactActions();
}

export async function createImpactAction(
  input: {
    kaizenSrNo: string;
    kaizenTitle: string;
    department: string;
    category: string;
    impactDescription: string;
    assignedOwner: string;
    targetDate?: string;
    status: string;
    actionTaken: string;
    closedDate: string;
    verifiedBy: string;
  },
  user: AuthenticatedUser
) {
  return kaizenRepo.createImpactAction({
    id: `ia-${crypto.randomUUID().slice(0, 12)}`,
    kaizenSrNo: input.kaizenSrNo,
    kaizenTitle: input.kaizenTitle,
    department: input.department,
    category: input.category,
    impactDescription: input.impactDescription,
    assignedOwner: input.assignedOwner,
    targetDate: input.targetDate || new Date().toISOString().split('T')[0],
    status: input.status,
    actionTaken: input.actionTaken,
    closedDate: input.closedDate,
    verifiedBy: input.verifiedBy,
    createdByUserId: user.isServiceAccount ? null : user.id,
  });
}

export async function updateImpactAction(
  id: string,
  updates: Record<string, unknown>
) {
  const updated = await kaizenRepo.updateImpactAction(id, updates);
  if (!updated) throw new NotFoundError('Impact Action not found');
  return updated;
}

export async function deleteImpactAction(id: string) {
  const deleted = await kaizenRepo.deleteImpactAction(id);
  if (!deleted) throw new NotFoundError('Impact Action not found');
  return deleted;
}
