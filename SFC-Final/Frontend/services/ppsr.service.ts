import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { BadRequestError, NotFoundError } from '../lib/errors';
import { config } from '../lib/config';
import type { AuthenticatedUser } from '../middleware/auth';
import { resolvePhotoUrl } from '../storage/photoStorage';
import * as ppsrRepo from '../repos/ppsr.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';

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

export async function listPpsrReports() {
  return ppsrRepo.listPpsrReports();
}

export async function createPpsrReport(
  input: Record<string, unknown>,
  user: AuthenticatedUser
) {
  const ppsrNo = await nextSequenceNumber('PPSR', new Date().getFullYear(), 3);
  const sketchPhoto = await resolvePhotoUrl(
    input.sketchPhoto as string | null | undefined,
    'ppsr',
    user.isServiceAccount ? null : user.id
  );

  const {
    id: _ignoredId,
    ppsrNo: _ignoredNo,
    title,
    problemStatement,
    rootCauseAnalysis,
    containmentAction,
    permanentCorrectiveAction,
    validationCheck,
    status,
    targetDate,
    leadOwner,
    sketchPhoto: _ignoredSketch,
    createdAt: _ignoredCreatedAt,
    ...extraPayload
  } = input;

  return ppsrRepo.createPpsrReport({
    id: `pp-${crypto.randomUUID().slice(0, 12)}`,
    ppsrNo,
    title: String(title || 'Untitled Problem'),
    problemStatement: String(problemStatement || ''),
    rootCauseAnalysis: String(rootCauseAnalysis || ''),
    containmentAction: String(containmentAction || ''),
    permanentCorrectiveAction: String(permanentCorrectiveAction || ''),
    validationCheck: String(validationCheck || ''),
    status: String(status || 'Open'),
    targetDate: String(targetDate || ''),
    leadOwner: String(leadOwner || user.displayLabel),
    sketchPhoto,
    payload: extraPayload,
    createdByUserId: user.isServiceAccount ? null : user.id,
  });
}

export async function updatePpsrReport(
  id: string,
  updates: Record<string, unknown>,
  user: AuthenticatedUser
) {
  const existing = await ppsrRepo.findPpsrReportById(id);
  if (!existing) throw new NotFoundError('PPSR not found');

  const sketchPhoto =
    updates.sketchPhoto !== undefined
      ? await resolvePhotoUrl(
          updates.sketchPhoto as string | null,
          'ppsr',
          user.id
        )
      : undefined;

  const {
    id: _id,
    ppsrNo: _ppsrNo,
    title,
    problemStatement,
    rootCauseAnalysis,
    containmentAction,
    permanentCorrectiveAction,
    validationCheck,
    status,
    targetDate,
    leadOwner,
    sketchPhoto: _sketch,
    createdAt: _createdAt,
    ...rest
  } = updates;

  const existingExtra = { ...existing };
  for (const k of [
    'id',
    'ppsrNo',
    'title',
    'problemStatement',
    'rootCauseAnalysis',
    'containmentAction',
    'permanentCorrectiveAction',
    'validationCheck',
    'status',
    'targetDate',
    'leadOwner',
    'sketchPhoto',
    'createdAt',
  ]) {
    delete existingExtra[k];
  }

  const patch: Record<string, unknown> = {
    payload: {
      ...existingExtra,
      ...rest,
    },
  };

  if (title !== undefined) patch.title = String(title);
  if (problemStatement !== undefined) patch.problemStatement = String(problemStatement);
  if (rootCauseAnalysis !== undefined) patch.rootCauseAnalysis = String(rootCauseAnalysis);
  if (containmentAction !== undefined) patch.containmentAction = String(containmentAction);
  if (permanentCorrectiveAction !== undefined) {
    patch.permanentCorrectiveAction = String(permanentCorrectiveAction);
  }
  if (validationCheck !== undefined) patch.validationCheck = String(validationCheck);
  if (status !== undefined) patch.status = String(status);
  if (targetDate !== undefined) patch.targetDate = String(targetDate);
  if (leadOwner !== undefined) patch.leadOwner = String(leadOwner);
  if (sketchPhoto !== undefined) patch.sketchPhoto = sketchPhoto;

  return ppsrRepo.updatePpsrReport(id, patch);
}

export async function listPpsrMeetings() {
  return ppsrRepo.listPpsrMeetings();
}

export async function createPpsrMeeting(
  input: {
    meetingDate?: string;
    chairperson?: string;
    attendees?: string;
    keyDiscussionPoints: string;
    discussedPpsrIds?: string[];
    nextReviewDate?: string;
  },
  user: AuthenticatedUser
) {
  return ppsrRepo.createPpsrMeeting({
    id: `mtg-${crypto.randomUUID().slice(0, 12)}`,
    meetingDate:
      input.meetingDate || new Date().toISOString().split('T')[0],
    chairperson: input.chairperson || user.displayLabel,
    attendees: input.attendees || '',
    keyDiscussionPoints: input.keyDiscussionPoints,
    discussedPpsrIds: input.discussedPpsrIds || [],
    nextReviewDate: input.nextReviewDate || '',
    createdByUserId: user.isServiceAccount ? null : user.id,
  });
}

export async function generateAiPsq(input: {
  title: string;
  problemDescription: string;
  area: string;
  line: string;
  station: string;
  partName: string;
  partNo: string;
  rejectionRate: string;
  scrapCost: string;
}) {
  const ai = getGeminiClient();

  const systemInstruction = `You are a world-class automotive quality & reliability engineering expert specializing in the PSQ (Problem Solving Questions / Progressive Sifting Questionnaire) Cause Localization and Elimination Strategy Tree methodology.
Construct a hierarchical Elimination Strategy Tree JSON with: projectStatement, bigXTarget, ftqRejectionRate, estimatedCost, and rootNodes.`;

  const userPrompt = `Manufacturing Defect Context:
- Problem Title: ${input.title || 'Component Defect'}
- Problem Description: ${input.problemDescription || 'Quality non-conformity detected on production line'}
- Area / Plant: ${input.area || 'Manufacturing Plant'}
- Line: ${input.line || 'Assembly Line'}
- Station: ${input.station || 'Inspection / Assembly Station'}
- Part Name / No: ${input.partName || 'Automotive Component'} (${input.partNo || 'N/A'})
- Rejection Rate: ${input.rejectionRate || '2.5%'}
- Scrap / Rework Cost: ${input.scrapCost || '1800 €'}`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
    },
  });

  const aiText = response.text || '{}';
  return JSON.parse(aiText.trim());
}
