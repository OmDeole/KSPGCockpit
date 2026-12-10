import React, { useMemo, useState } from 'react';
import {
  AccidentReport,
  NearMissReport,
  SafetyAuditLog,
  SafetyCommitteePolicy,
  SafetyNotification,
  SafetyObservation,
  SafetyReviewDecision,
  SafetyRole,
} from '../../types';
import { Badge, Banner, Button, Card, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import {
  GovernanceQueueItem,
  GovernanceRecordKind,
  SafetyGovernanceDialogs,
} from './SafetyGovernanceDialogs';

type RecordKind = GovernanceRecordKind;
type QueueItem = GovernanceQueueItem;

export interface SafetyGovernanceCenterProps {
  safetyRole: SafetyRole;
  currentUsername: string;
  observations: SafetyObservation[];
  nearMisses: NearMissReport[];
  accidents: AccidentReport[];
  policy: SafetyCommitteePolicy;
  notifications: SafetyNotification[];
  auditLogs: SafetyAuditLog[];
  onRefreshAll: () => Promise<void>;
  onSubmitDraft: (kind: 'observation' | 'nearmiss', id: string) => Promise<void>;
  onDeleteDraft: (kind: 'observation' | 'nearmiss', id: string) => Promise<void>;
  onCastCommitteeDecision: (payload: {
    recordType: RecordKind;
    recordId: string;
    decision: SafetyReviewDecision;
    remarks: string;
  }) => Promise<void>;
  onUpdatePolicy: (payload: Partial<SafetyCommitteePolicy>) => Promise<void>;
  onAssignReviewers: (kind: RecordKind, id: string, reviewers: { username: string; name?: string }[]) => Promise<void>;
  onRequestClarification: (kind: RecordKind, id: string, note: string) => Promise<void>;
  onRespondClarification: (kind: RecordKind, id: string, response: string) => Promise<void>;
  onReopenRecord: (kind: RecordKind, id: string, reason: string) => Promise<void>;
  onCloseRecord: (kind: RecordKind, id: string, overrideReason?: string) => Promise<void>;
  onMarkNotificationsRead: (id?: string) => Promise<void>;
  onLoadAuditLogs: () => Promise<void>;
  onRaiseAccident?: () => void;
}

const reviewTone = (status?: string): 'neutral' | 'brand' | 'ok' | 'warn' | 'danger' => {
  switch (status) {
    case 'Approved':
      return 'ok';
    case 'Rejected':
      return 'danger';
    case 'Clarification Requested':
    case 'Changes Recommended':
      return 'warn';
    case 'Pending Committee Review':
    case 'Submitted':
      return 'brand';
    default:
      return 'neutral';
  }
};

export default function SafetyGovernanceCenter({
  safetyRole,
  currentUsername,
  observations,
  nearMisses,
  accidents,
  policy,
  notifications,
  auditLogs,
  onSubmitDraft,
  onDeleteDraft,
  onCastCommitteeDecision,
  onUpdatePolicy,
  onAssignReviewers,
  onRequestClarification,
  onRespondClarification,
  onReopenRecord,
  onCloseRecord,
  onMarkNotificationsRead,
  onLoadAuditLogs,
  onRaiseAccident,
}: SafetyGovernanceCenterProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'clarification' | 'drafts' | 'overdue'>('all');
  const [busyError, setBusyError] = useState<string | null>(null);
  const [busySuccess, setBusySuccess] = useState<string | null>(null);

  // Dialog states
  const [reviewTarget, setReviewTarget] = useState<QueueItem | null>(null);
  const [reviewDecision, setReviewDecision] = useState<SafetyReviewDecision>('Approve');
  const [reviewRemarks, setReviewRemarks] = useState('');

  const [clarifyTarget, setClarifyTarget] = useState<{ item: QueueItem; mode: 'request' | 'respond' } | null>(null);
  const [clarifyText, setClarifyText] = useState('');

  const [reopenTarget, setReopenTarget] = useState<QueueItem | null>(null);
  const [reopenReason, setReopenReason] = useState('');

  const [closeTarget, setCloseTarget] = useState<QueueItem | null>(null);
  const [closeOverrideReason, setCloseOverrideReason] = useState('');

  const [assignTarget, setAssignTarget] = useState<QueueItem | null>(null);
  const [assignUsernamesText, setAssignUsernamesText] = useState('');

  const [policyOpen, setPolicyOpen] = useState(false);
  const [quorumInput, setQuorumInput] = useState(String(policy.quorumCount || 2));
  const [ruleInput, setRuleInput] = useState<'majority' | 'unanimous' | 'any_one'>(policy.approvalRule || 'majority');
  const [visInput, setVisInput] = useState<'transparent' | 'after_vote'>(policy.decisionVisibility || 'after_vote');
  const [reviewersInput, setReviewersInput] = useState(
    (policy.eligibleReviewers || []).map((r) => r.username).join(', ')
  );

  const [auditOpen, setAuditOpen] = useState(false);

  const unreadNotifications = useMemo(() => notifications.filter((n) => !n.isRead), [notifications]);

  const queueItems: QueueItem[] = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const items: QueueItem[] = [];

    observations.forEach((o) => {
      items.push({
        kind: 'observation',
        id: o.id,
        code: `SO #${o.srNo}`,
        title: o.beforeCondition || 'Safety observation',
        location: `${o.minifactory} — ${o.station}`,
        reporter: o.raisedBy,
        status: o.status,
        reviewStatus: o.reviewStatus || 'Pending Committee Review',
        dueDate: o.dueDate || o.targetDate || '',
        createdAt: o.createdAt,
        raw: o,
      });
    });

    nearMisses.forEach((n) => {
      items.push({
        kind: 'nearmiss',
        id: n.id,
        code: `NM #${n.srNo}`,
        title: n.briefDescription || 'Near miss report',
        location: `${n.deptPlant} — ${n.exactLocation}`,
        reporter: n.incidentReportedBy,
        status: n.status,
        reviewStatus: n.reviewStatus || 'Pending Committee Review',
        dueDate: n.actionTargetDate || '',
        createdAt: n.createdAt,
        raw: n,
      });
    });

    if (safetyRole !== 'initiator') {
      accidents.forEach((a) => {
        items.push({
          kind: 'accident',
          id: a.id,
          code: `ACC ${a.recordNo}`,
          title: `${a.natureOfInjury || 'Injury'} (${a.bodyPartInjured || 'Unspecified'})`,
          location: `${a.division} — ${a.exactSite || a.department}`,
          reporter: a.medicalOfficerName,
          status: a.status,
          reviewStatus: a.reviewStatus || 'Pending Committee Review',
          dueDate: a.investigationDate || '',
          createdAt: a.createdAt,
          raw: a,
        });
      });
    }

    return items.filter((it) => {
      if (filterMode === 'pending') return it.reviewStatus === 'Pending Committee Review';
      if (filterMode === 'clarification') {
        const medClar = it.kind === 'accident' && (it.raw as AccidentReport).medicalClarificationRequested;
        return it.reviewStatus === 'Clarification Requested' || it.reviewStatus === 'Changes Recommended' || medClar;
      }
      if (filterMode === 'drafts') return it.reviewStatus === 'Draft';
      if (filterMode === 'overdue') {
        return it.status !== 'Closed' && it.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(it.dueDate) && it.dueDate < todayStr;
      }
      return true;
    });
  }, [observations, nearMisses, accidents, safetyRole, filterMode]);

  const runAction = async (fn: () => Promise<void>, successMsg: string) => {
    setBusyError(null);
    setBusySuccess(null);
    try {
      await fn();
      setBusySuccess(successMsg);
    } catch (err: any) {
      setBusyError(err?.message || 'Action could not be completed.');
    }
  };

  return (
    <div className="space-y-4">
      {busyError && (
        <Banner
          tone="danger"
          title="Action failed"
          action={<Button size="sm" variant="ghost" onClick={() => setBusyError(null)}>Dismiss</Button>}
        >
          {busyError}
        </Banner>
      )}
      {busySuccess && (
        <Banner
          tone="ok"
          title="Saved"
          action={<Button size="sm" variant="ghost" onClick={() => setBusySuccess(null)}>Dismiss</Button>}
        >
          {busySuccess}
        </Banner>
      )}

      {unreadNotifications.length > 0 && (
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Badge tone="brand">{unreadNotifications.length} unread</Badge>
              <span className="text-sm font-medium text-ink">Safety workflow notifications</span>
            </div>
            <Button size="sm" variant="secondary" onClick={() => onMarkNotificationsRead()}>
              Mark all read
            </Button>
          </div>
          <div className="space-y-1.5">
            {unreadNotifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-3 rounded-md bg-sunken px-3 py-2 text-xs text-ink"
              >
                <span>{n.message}</span>
                <Button size="sm" variant="ghost" onClick={() => onMarkNotificationsRead(n.id)}>
                  Dismiss
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Role Controls Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={filterMode === 'all' ? 'primary' : 'secondary'}
              onClick={() => setFilterMode('all')}
            >
              All records
            </Button>
            <Button
              size="sm"
              variant={filterMode === 'pending' ? 'primary' : 'secondary'}
              onClick={() => setFilterMode('pending')}
            >
              Pending committee review
            </Button>
            <Button
              size="sm"
              variant={filterMode === 'clarification' ? 'primary' : 'secondary'}
              onClick={() => setFilterMode('clarification')}
            >
              Clarification requested
            </Button>
            {safetyRole === 'initiator' && (
              <Button
                size="sm"
                variant={filterMode === 'drafts' ? 'primary' : 'secondary'}
                onClick={() => setFilterMode('drafts')}
              >
                My drafts
              </Button>
            )}
            {safetyRole === 'coordinator' && (
              <Button
                size="sm"
                variant={filterMode === 'overdue' ? 'primary' : 'secondary'}
                onClick={() => setFilterMode('overdue')}
              >
                Overdue items
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {safetyRole === 'coordinator' && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setQuorumInput(String(policy.quorumCount || 2));
                    setRuleInput(policy.approvalRule || 'majority');
                    setVisInput(policy.decisionVisibility || 'after_vote');
                    setReviewersInput((policy.eligibleReviewers || []).map((r) => r.username).join(', '));
                    setPolicyOpen(true);
                  }}
                >
                  Configure committee policy
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await onLoadAuditLogs();
                    setAuditOpen(true);
                  }}
                >
                  View audit history
                </Button>
              </>
            )}
            {safetyRole === 'medical_officer' && onRaiseAccident && (
              <Button size="sm" variant="primary" onClick={onRaiseAccident}>
                Create accident report
              </Button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
          <span>
            Committee rule: <strong className="text-ink">{policy.approvalRule}</strong> (quorum {policy.quorumCount})
          </span>
          <span>
            Peer vote visibility:{' '}
            <strong className="text-ink">
              {policy.decisionVisibility === 'after_vote' ? 'Hidden until own vote' : 'Transparent'}
            </strong>
          </span>
          {safetyRole === 'committee' && (
            <span>Medical clinical details on accidents are redacted; only injury, body part, mandays lost, and return-to-duty are shown.</span>
          )}
        </div>
      </Card>

      {/* Queue Table */}
      <Card>
        {queueItems.length === 0 ? (
          <EmptyState
            title="No matching safety records"
            body="Adjust the status filter or submit a new record to see items here."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Record</Th>
                <Th>Summary</Th>
                <Th>Workflow &amp; Committee Status</Th>
                <Th>Votes</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {queueItems.map((it) => {
                const summary = (it.raw as any).committeeSummary;
                const isOwner = (it.raw as any).createdByUsername === currentUsername;
                const clarNote =
                  it.kind === 'accident'
                    ? (it.raw as AccidentReport).medicalClarificationNote
                    : (it.raw as SafetyObservation).clarificationRequestNote;
                const medClarRequested =
                  it.kind === 'accident' && Boolean((it.raw as AccidentReport).medicalClarificationRequested);

                return (
                  <Tr key={`${it.kind}-${it.id}`}>
                    <Td>
                      <div className="font-medium text-ink">{it.code}</div>
                      <div className="text-xs text-ink-muted">{it.location}</div>
                      <div className="text-xs text-ink-muted">By {it.reporter}</div>
                    </Td>
                    <Td>
                      <div className="text-sm text-ink line-clamp-2 max-w-md">{it.title}</div>
                      {clarNote && (
                        <div className="mt-1 text-xs text-warn-ink bg-warn-tint px-2 py-1 rounded">
                          Clarification note: {clarNote}
                        </div>
                      )}
                      {it.kind === 'accident' && (it.raw as AccidentReport).medicalRedacted && (
                        <div className="mt-1 text-xs text-ink-muted">
                          Mandays lost: {(it.raw as AccidentReport).mandaysLost} • Return:{' '}
                          {(it.raw as AccidentReport).resumedDutyDate || 'Pending'}
                        </div>
                      )}
                    </Td>
                    <Td>
                      <div className="flex flex-col gap-1 items-start">
                        <Badge tone={it.status === 'Closed' ? 'ok' : 'neutral'}>{it.status}</Badge>
                        <Badge tone={reviewTone(it.reviewStatus)}>{it.reviewStatus}</Badge>
                      </div>
                    </Td>
                    <Td>
                      {summary ? (
                        <div className="text-xs text-ink-muted space-y-0.5">
                          <div>
                            {summary.totalVotes}/{summary.requiredQuorum} votes (Approve: {summary.approveCount}, Reject:{' '}
                            {summary.rejectCount})
                          </div>
                          {summary.canSeePeerDecisions && summary.reviews?.length > 0 && (
                            <div className="space-y-0.5">
                              {summary.reviews.map((r: any) => (
                                <div key={r.id}>
                                  {r.reviewerName}: <strong className="text-ink">{r.decision}</strong>
                                </div>
                              ))}
                            </div>
                          )}
                          {!summary.canSeePeerDecisions && summary.totalVotes > 0 && (
                            <div>Peer votes hidden until you vote</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">Not queued</span>
                      )}
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1.5">
                        {safetyRole === 'initiator' && it.kind !== 'accident' && it.reviewStatus === 'Draft' && isOwner && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => runAction(() => onSubmitDraft(it.kind as 'observation' | 'nearmiss', it.id), 'Draft submitted to review committee.')}
                            >
                              Submit for review
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => runAction(() => onDeleteDraft(it.kind as 'observation' | 'nearmiss', it.id), 'Draft deleted.')}
                            >
                              Delete draft
                            </Button>
                          </>
                        )}

                        {safetyRole === 'initiator' &&
                          it.kind !== 'accident' &&
                          isOwner &&
                          (it.reviewStatus === 'Clarification Requested' || it.reviewStatus === 'Changes Recommended') && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => {
                                setClarifyTarget({ item: it, mode: 'respond' });
                                setClarifyText('');
                              }}
                            >
                              Respond to clarification
                            </Button>
                          )}

                        {safetyRole === 'committee' && it.reviewStatus !== 'Draft' && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => {
                              setReviewTarget(it);
                              setReviewDecision(summary?.myDecision?.decision || 'Approve');
                              setReviewRemarks(summary?.myDecision?.remarks || '');
                            }}
                          >
                            {summary?.myDecision ? 'Update my decision' : 'Submit review decision'}
                          </Button>
                        )}

                        {safetyRole === 'medical_officer' && it.kind === 'accident' && medClarRequested && (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => {
                              setClarifyTarget({ item: it, mode: 'respond' });
                              setClarifyText('');
                            }}
                          >
                            Provide medical clarification
                          </Button>
                        )}

                        {safetyRole === 'coordinator' && it.reviewStatus !== 'Draft' && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setClarifyTarget({ item: it, mode: 'request' });
                                setClarifyText('');
                              }}
                            >
                              Request clarification
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setAssignTarget(it);
                                setAssignUsernamesText(
                                  ((it.raw as any).assignedReviewers || [])
                                    .map((r: any) => (typeof r === 'string' ? r : r.username))
                                    .join(', ')
                                );
                              }}
                            >
                              Assign reviewers
                            </Button>
                            {it.status === 'Closed' ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  setReopenTarget(it);
                                  setReopenReason('');
                                }}
                              >
                                Reopen case
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => {
                                  setCloseTarget(it);
                                  setCloseOverrideReason('');
                                }}
                              >
                                Close case
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <SafetyGovernanceDialogs
        reviewTarget={reviewTarget}
        setReviewTarget={setReviewTarget}
        reviewDecision={reviewDecision}
        setReviewDecision={setReviewDecision}
        reviewRemarks={reviewRemarks}
        setReviewRemarks={setReviewRemarks}
        onCastCommitteeDecision={onCastCommitteeDecision}
        clarifyTarget={clarifyTarget}
        setClarifyTarget={setClarifyTarget}
        clarifyText={clarifyText}
        setClarifyText={setClarifyText}
        onRequestClarification={onRequestClarification}
        onRespondClarification={onRespondClarification}
        reopenTarget={reopenTarget}
        setReopenTarget={setReopenTarget}
        reopenReason={reopenReason}
        setReopenReason={setReopenReason}
        onReopenRecord={onReopenRecord}
        closeTarget={closeTarget}
        setCloseTarget={setCloseTarget}
        closeOverrideReason={closeOverrideReason}
        setCloseOverrideReason={setCloseOverrideReason}
        onCloseRecord={onCloseRecord}
        assignTarget={assignTarget}
        setAssignTarget={setAssignTarget}
        assignUsernamesText={assignUsernamesText}
        setAssignUsernamesText={setAssignUsernamesText}
        onAssignReviewers={onAssignReviewers}
        policyOpen={policyOpen}
        setPolicyOpen={setPolicyOpen}
        quorumInput={quorumInput}
        setQuorumInput={setQuorumInput}
        ruleInput={ruleInput}
        setRuleInput={setRuleInput}
        visInput={visInput}
        setVisInput={setVisInput}
        reviewersInput={reviewersInput}
        setReviewersInput={setReviewersInput}
        onUpdatePolicy={onUpdatePolicy}
        auditOpen={auditOpen}
        setAuditOpen={setAuditOpen}
        auditLogs={auditLogs}
        runAction={runAction}
      />
    </div>
  );
}
