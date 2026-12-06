import { jsPDF } from 'jspdf';
import type { FiveSAuditDto } from '../repos/fivesAudit.repo';

function sanitizeAscii(text: string): string {
  return (text || '')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateAuditSheetPdf(audit: FiveSAuditDto): {
  buffer: Buffer;
  fileName: string;
} {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > 278) {
      doc.addPage();
      y = 16;
    }
  };

  // Header Band
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y - 6, contentWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('LEAN MANUFACTURING WORKPLACE ORGANIZATION SYSTEM (5S)', margin + 4, y);
  doc.setFontSize(14);
  doc.text('OFFICIAL 5S AUDIT REPORT & CHECKPOINT SHEET', margin + 4, y + 7);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Audit No: ${sanitizeAscii(audit.auditNo || audit.id)}   |   Date: ${sanitizeAscii(audit.auditDate)}   |   Status: ${sanitizeAscii(audit.reviewStatus)}`,
    margin + 4,
    y + 13
  );
  y += 24;

  // Metadata Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, 26, 'FD');
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`Area / Cell: ${sanitizeAscii(audit.area)}`, margin + 4, y + 6);
  doc.text(`Zone: ${sanitizeAscii(audit.plantZone || 'Shopfloor')}`, margin + 4, y + 12);
  doc.text(`Auditor: ${sanitizeAscii(audit.auditor)}`, margin + 4, y + 18);
  doc.text(
    `Shift: ${sanitizeAscii(audit.shift)}   |   Type: ${sanitizeAscii(audit.auditType)}`,
    margin + 4,
    y + 23
  );

  // Score Summary Callout on Right
  doc.setFillColor(37, 99, 235);
  doc.rect(margin + contentWidth - 46, y + 2, 43, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text('COMPLIANCE INDEX', margin + contentWidth - 42, y + 7);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`${audit.totalScore}%`, margin + contentWidth - 42, y + 15);
  doc.setFontSize(8);
  doc.text(
    `Grade ${sanitizeAscii(audit.grade)} | ${sanitizeAscii(audit.status)}`,
    margin + contentWidth - 42,
    y + 21
  );
  y += 32;

  // 5-Pillar Breakdown Strip
  const pillars = [
    { label: '1S Sort', score: audit.sortScore },
    { label: '2S SetInOrder', score: audit.setInOrderScore },
    { label: '3S Shine', score: audit.shineScore },
    { label: '4S Standardize', score: audit.standardizeScore },
    { label: '5S Sustain', score: audit.sustainScore },
  ];
  const colW = contentWidth / 5;
  pillars.forEach((p, idx) => {
    const x = margin + idx * colW;
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(x, y, colW - 2, 14, 'FD');
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(p.label.toUpperCase(), x + 3, y + 5);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.text(`${Number(p.score).toFixed(1)} / 5`, x + 3, y + 11);
  });
  y += 20;

  // Checklist Matrix
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`25-Point Checkpoint Matrix (${audit.checklist.length} criteria)`, margin, y);
  y += 4;

  // Table header
  doc.setFillColor(226, 232, 240);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setFontSize(7.5);
  doc.text('PILLAR', margin + 2, y + 4.8);
  doc.text('CHECKPOINT & STANDARD', margin + 24, y + 4.8);
  doc.text('SCORE', margin + contentWidth - 16, y + 4.8);
  y += 8;

  doc.setFont('helvetica', 'normal');
  for (const item of audit.checklist) {
    const lineText = `${sanitizeAscii(item.checkpoint)} - ${sanitizeAscii(item.standard)}`;
    const wrapped = doc.splitTextToSize(lineText, contentWidth - 46) as string[];
    const rowH = Math.max(7, wrapped.length * 3.8 + 2.5);
    ensureSpace(rowH + 2);

    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, rowH, 'S');

    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(sanitizeAscii(item.pillar.split('-')[0]), margin + 2, y + 4.5);
    doc.text(wrapped, margin + 24, y + 4.2);

    doc.setFont('helvetica', 'bold');
    if (item.score <= 2) doc.setTextColor(190, 18, 60);
    else if (item.score === 3) doc.setTextColor(180, 83, 9);
    else doc.setTextColor(4, 120, 87);
    doc.text(`${item.score}/5`, margin + contentWidth - 15, y + 4.5);
    doc.setFont('helvetica', 'normal');

    y += rowH;
  }

  y += 5;
  ensureSpace(26);

  // Remarks & Review Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  const remarkText = sanitizeAscii(
    audit.remarks || 'Workplace evaluated against standardized 5S criteria.'
  );
  const remarkLines = doc.splitTextToSize(remarkText, contentWidth - 8) as string[];
  const boxH = Math.max(14, remarkLines.length * 4 + 8);
  doc.rect(margin, y, contentWidth, boxH, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('AUDITOR REMARKS & OBSERVATIONS', margin + 4, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(remarkLines, margin + 4, y + 10);
  y += boxH + 8;

  // Footer Signatures
  ensureSpace(18);
  doc.setDrawColor(148, 163, 184);
  const sigW = contentWidth / 3 - 4;
  const sigs = [
    { label: 'AUDITED BY', value: sanitizeAscii(audit.auditor) },
    {
      label: 'REVIEWED / LOCKED BY',
      value: sanitizeAscii(audit.reviewedBy || 'Pending Review'),
    },
    { label: 'LINKED CAPAS', value: `${audit.actionItems.length} CAPA(s) Logged` },
  ];
  sigs.forEach((sig, i) => {
    const sx = margin + i * (sigW + 6);
    doc.line(sx, y + 8, sx + sigW, y + 8);
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(sig.label, sx, y + 3);
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(sig.value, sx, y + 12.5);
  });

  const safeRef = (audit.auditNo || audit.id).replace(/[^a-zA-Z0-9_-]/g, '-');
  return {
    buffer: Buffer.from(doc.output('arraybuffer')),
    fileName: `5S-Audit-${safeRef}.pdf`,
  };
}
