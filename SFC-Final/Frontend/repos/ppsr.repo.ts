import { desc, eq } from 'drizzle-orm';
import { db } from '../db';
import { ppsrMeetings, ppsrReports } from '../db/schema';

export type PpsrReportRow = typeof ppsrReports.$inferSelect;
export type PpsrMeetingRow = typeof ppsrMeetings.$inferSelect;

export interface PpsrReportDto {
  id: string;
  ppsrNo: string;
  title: string;
  problemStatement: string;
  rootCauseAnalysis: string;
  containmentAction: string;
  permanentCorrectiveAction: string;
  validationCheck: string;
  status: string;
  targetDate: string;
  leadOwner: string;
  sketchPhoto?: string;
  createdAt: string;
  [key: string]: unknown;
}

export interface PpsrMeetingDto {
  id: string;
  meetingDate: string;
  chairperson: string;
  attendees: string;
  keyDiscussionPoints: string;
  discussedPpsrIds: string[];
  nextReviewDate: string;
  createdAt: string;
}

function mapPpsrDto(row: PpsrReportRow): PpsrReportDto {
  return {
    ...(row.payload || {}),
    id: row.id,
    ppsrNo: row.ppsrNo,
    title: row.title,
    problemStatement: row.problemStatement,
    rootCauseAnalysis: row.rootCauseAnalysis,
    containmentAction: row.containmentAction,
    permanentCorrectiveAction: row.permanentCorrectiveAction,
    validationCheck: row.validationCheck,
    status: row.status,
    targetDate: row.targetDate,
    leadOwner: row.leadOwner,
    ...(row.sketchPhoto ? { sketchPhoto: row.sketchPhoto } : {}),
    createdAt: row.createdAt.toISOString(),
  };
}

function mapMeetingDto(row: PpsrMeetingRow): PpsrMeetingDto {
  return {
    id: row.id,
    meetingDate: row.meetingDate,
    chairperson: row.chairperson,
    attendees: row.attendees,
    keyDiscussionPoints: row.keyDiscussionPoints,
    discussedPpsrIds: row.discussedPpsrIds || [],
    nextReviewDate: row.nextReviewDate,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listPpsrReports(): Promise<PpsrReportDto[]> {
  const rows = await db
    .select()
    .from(ppsrReports)
    .orderBy(desc(ppsrReports.createdAt));
  return rows.map(mapPpsrDto);
}

export async function findPpsrReportById(
  id: string
): Promise<PpsrReportDto | null> {
  const [row] = await db
    .select()
    .from(ppsrReports)
    .where(eq(ppsrReports.id, id))
    .limit(1);
  return row ? mapPpsrDto(row) : null;
}

export async function createPpsrReport(
  input: typeof ppsrReports.$inferInsert
): Promise<PpsrReportDto> {
  const [row] = await db.insert(ppsrReports).values(input).returning();
  return mapPpsrDto(row);
}

export async function updatePpsrReport(
  id: string,
  updates: Partial<typeof ppsrReports.$inferInsert>
): Promise<PpsrReportDto | null> {
  const [row] = await db
    .update(ppsrReports)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(ppsrReports.id, id))
    .returning();
  return row ? mapPpsrDto(row) : null;
}

export async function listPpsrMeetings(): Promise<PpsrMeetingDto[]> {
  const rows = await db
    .select()
    .from(ppsrMeetings)
    .orderBy(desc(ppsrMeetings.createdAt));
  return rows.map(mapMeetingDto);
}

export async function createPpsrMeeting(
  input: typeof ppsrMeetings.$inferInsert
): Promise<PpsrMeetingDto> {
  const [row] = await db.insert(ppsrMeetings).values(input).returning();
  return mapMeetingDto(row);
}
