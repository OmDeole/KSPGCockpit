import React from 'react';
import { History, RotateCcw, UserPlus } from 'lucide-react';
import { DepartmentLookup, EmployeeLookup, RedFlag, RedFlagAuditLogEntry, RedFlagComment } from '../../../../types';

export function RedFlagActionCommentsTab({
  redFlag,
  commentsList,
  canComment,
  newCommentType,
  setNewCommentType,
  newCommentBody,
  setNewCommentBody,
  isPostingComment,
  serverModuleRole,
  isCoordinator,
  onPostComment
}: {
  redFlag: RedFlag;
  commentsList: RedFlagComment[];
  canComment: boolean;
  newCommentType: RedFlagComment['commentType'];
  setNewCommentType: (v: RedFlagComment['commentType']) => void;
  newCommentBody: string;
  setNewCommentBody: (v: string) => void;
  isPostingComment: boolean;
  serverModuleRole: string;
  isCoordinator: boolean;
  onPostComment: (e: React.FormEvent) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-lg flex items-center justify-between text-xs">
        <div>
          <strong className="text-sky-950 uppercase block font-bold">Workflow Comments, Observations &amp; Clarifications</strong>
          <span className="text-sky-800">Initiators can reply to clarifications; Action Owners view QA return feedback; Quality Reviewers post verification observations.</span>
        </div>
        {redFlag.clarificationRequested && (
          <span className="px-2.5 py-1 bg-amber-100 border border-amber-300 text-amber-900 rounded font-bold text-xs">
            Clarification Requested
          </span>
        )}
      </div>

      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
        {commentsList.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-xl">
            No comments or feedback remarks posted yet.
          </div>
        ) : (
          commentsList.map((c) => (
            <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{c.authorName}</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono text-xs">{c.authorRole}</span>
                  <span className={`px-1.5 py-0.5 rounded font-bold text-xs ${
                    c.commentType === 'RETURN_FEEDBACK' ? 'bg-rose-100 text-rose-800' :
                    c.commentType === 'CLARIFICATION_REQUEST' ? 'bg-amber-100 text-amber-800' :
                    c.commentType === 'QUALITY_OBSERVATION' ? 'bg-sky-100 text-sky-800' :
                    'bg-emerald-100 text-emerald-800'
                  }`}>
                    {c.commentType.replace(/_/g, ' ')}
                  </span>
                </div>
                <span className="text-slate-400 font-mono">{new Date(c.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">{c.body}</p>
            </div>
          ))
        )}
      </div>

      {canComment && (
        <form onSubmit={onPostComment} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">Add Comment / Response</label>
            <select
              value={newCommentType}
              onChange={(e) => setNewCommentType(e.target.value as RedFlagComment['commentType'])}
              className="text-xs px-2.5 py-1 border border-slate-300 rounded bg-white font-semibold"
            >
              <option value="COMMENT">General Comment</option>
              <option value="CLARIFICATION_RESPONSE">Clarification Response</option>
              {(serverModuleRole === 'quality_reviewer' || isCoordinator) && (
                <>
                  <option value="QUALITY_OBSERVATION">Quality Observation</option>
                  <option value="CLARIFICATION_REQUEST">Request Initiator / Owner Clarification</option>
                </>
              )}
              {isCoordinator && <option value="COORDINATOR_NOTE">Coordinator Note</option>}
            </select>
          </div>
          <textarea
            rows={3}
            value={newCommentBody}
            onChange={(e) => setNewCommentBody(e.target.value)}
            placeholder="Write your clarification, QA observation, or update..."
            className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none focus:border-slate-900"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPostingComment || !newCommentBody.trim()}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
            >
              {isPostingComment ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function RedFlagActionGovernanceTab({
  redFlag,
  departments,
  employees,
  canReassign,
  reassignTargetDept,
  setReassignTargetDept,
  reassignTargetPerson,
  setReassignTargetPerson,
  reassignReason,
  setReassignReason,
  onCoordinatorReassign,
  canReopen,
  reopenTargetStatus,
  setReopenTargetStatus,
  reopenReason,
  setReopenReason,
  onCoordinatorReopen,
  canViewAuditLogs,
  loadingAuditLogs,
  auditLogs
}: {
  redFlag: RedFlag;
  departments: DepartmentLookup[];
  employees: EmployeeLookup[];
  canReassign: boolean;
  reassignTargetDept: string;
  setReassignTargetDept: (v: string) => void;
  reassignTargetPerson: string;
  setReassignTargetPerson: (v: string) => void;
  reassignReason: string;
  setReassignReason: (v: string) => void;
  onCoordinatorReassign: () => void;
  canReopen: boolean;
  reopenTargetStatus: string;
  setReopenTargetStatus: (v: string) => void;
  reopenReason: string;
  setReopenReason: (v: string) => void;
  onCoordinatorReopen: () => void;
  canViewAuditLogs: boolean;
  loadingAuditLogs: boolean;
  auditLogs: RedFlagAuditLogEntry[];
}) {
  return (
    <div className="space-y-6">
      {canReassign && (
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
          <h4 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-rose-600" />
            <span>Coordinator: Reassign Action Owner / Target Department</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <select value={reassignTargetDept} onChange={(e) => setReassignTargetDept(e.target.value)} className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="">Keep current department ({redFlag.targetDepartment})</option>
              {departments.filter(d => d.canBeTarget !== false).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select value={reassignTargetPerson} onChange={(e) => setReassignTargetPerson(e.target.value)} className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="">Select new Action Owner...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.label} ({emp.department})</option>
              ))}
            </select>
            <input type="text" value={reassignReason} onChange={(e) => setReassignReason(e.target.value)} placeholder="Reassignment reason (audit logged)" className="px-2.5 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={onCoordinatorReassign} className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg cursor-pointer">
              Confirm Reassignment
            </button>
          </div>
        </div>
      )}

      {canReopen && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
          <h4 className="text-xs font-bold text-amber-950 uppercase flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-amber-700" />
            <span>Coordinator: Authorize Record Reopen (Requires Reason)</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <select value={reopenTargetStatus} onChange={(e) => setReopenTargetStatus(e.target.value)} className="px-2.5 py-2 border border-amber-300 rounded-lg bg-white font-semibold">
              <option value="Open">Reopen to Stage 1/2 (Open)</option>
              <option value="Contained">Reopen to Contained</option>
              <option value="In-Progress">Reopen to In-Progress (Stage 3)</option>
            </select>
            <input type="text" value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} placeholder="Mandatory justification reason for reopening..." className="md:col-span-2 px-2.5 py-2 border border-amber-300 rounded-lg bg-white" />
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={onCoordinatorReopen} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg cursor-pointer">
              Authorize Reopen
            </button>
          </div>
        </div>
      )}

      {canViewAuditLogs && (
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
          <h4 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
            <History className="w-4 h-4 text-slate-700" />
            <span>Red Flag Audit Trail ({auditLogs.length})</span>
          </h4>
          {loadingAuditLogs ? (
            <div className="text-xs text-slate-500 p-4">Loading audit history...</div>
          ) : auditLogs.length === 0 ? (
            <div className="text-xs text-slate-500 p-4 border border-dashed border-slate-200 rounded-lg">
              No audit log entries recorded for this record.
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-2.5 text-xs flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono font-bold text-slate-900">{log.action}</span>
                    <span className="text-slate-500 ml-2">by <strong>{log.actorName}</strong></span>
                    {log.changes && Object.keys(log.changes).length > 0 && (
                      <pre className="text-xs text-slate-600 bg-slate-50 p-1.5 rounded mt-1 overflow-x-auto">{JSON.stringify(log.changes)}</pre>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-400 shrink-0">{new Date(log.at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function RedFlagEarlyClosureModal({
  reasonInput,
  setReasonInput,
  onClose,
  onConfirm
}: {
  reasonInput: string;
  setReasonInput: (v: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 uppercase">Authorize Early Closure</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
        <p className="text-xs text-slate-600">
          IATF rule requires keeping the point OPEN until 3-month (90 days) sustenance is achieved with zero recurrence.
          As <strong>Plant Head</strong>, please provide the formal justification reason for authorizing early closure:
        </p>
        <textarea
          value={reasonInput}
          onChange={(e) => setReasonInput(e.target.value)}
          placeholder="Enter formal justification (e.g. Line discontinued, permanent tooling redesign with zero recurrence)..."
          rows={4}
          className="w-full text-xs p-3 border border-slate-300 rounded-xl outline-none focus:border-slate-900"
        />
        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg">
            Confirm Early Closure
          </button>
        </div>
      </div>
    </div>
  );
}
