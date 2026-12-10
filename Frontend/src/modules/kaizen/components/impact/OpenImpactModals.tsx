import React from 'react';
import { Plus, X } from 'lucide-react';
import { Kaizen, OpenImpactAction } from '../../../../types';

interface OpenImpactCreateModalProps {
  kaizens: Kaizen[];
  selectedKaizenSrNo: string;
  setSelectedKaizenSrNo: (v: string) => void;
  newTitle: string;
  setNewTitle: (v: string) => void;
  newDept: string;
  setNewDept: (v: string) => void;
  newCategory: OpenImpactAction['category'];
  setNewCategory: (v: OpenImpactAction['category']) => void;
  newDescription: string;
  setNewDescription: (v: string) => void;
  newOwner: string;
  setNewOwner: (v: string) => void;
  newTargetDate: string;
  setNewTargetDate: (v: string) => void;
  onClose: () => void;
  onCreate: (e: React.FormEvent) => void;
}

export function OpenImpactCreateModal(p: OpenImpactCreateModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Plus className="w-5 h-5 text-emerald-400" />
            <h3 className="font-mono text-xs font-bold text-white uppercase">
              Log New Open Impact Action Item
            </h3>
          </div>
          <button onClick={p.onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={p.onCreate} className="p-6 space-y-4 font-sans text-xs">
          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
              Link to Kaizen Sheet (Optional):
            </label>
            <select
              value={p.selectedKaizenSrNo}
              onChange={(e) => {
                p.setSelectedKaizenSrNo(e.target.value);
                const k = p.kaizens.find(item => item.srNo === e.target.value);
                if (k) {
                  p.setNewTitle(k.title);
                  p.setNewDept(k.minifactory || 'MF1');
                }
              }}
              className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-mono text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">-- Standalone Shopfloor Action --</option>
              {p.kaizens.map(k => (
                <option key={k.id} value={k.srNo}>
                  [{k.srNo}] {k.title} ({k.minifactory})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
              Action Ref / Title:
            </label>
            <input
              type="text"
              value={p.newTitle}
              onChange={(e) => p.setNewTitle(e.target.value)}
              placeholder="e.g. Standardize O-ring torque fitting SOP"
              className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
                Department:
              </label>
              <select
                value={p.newDept}
                onChange={(e) => p.setNewDept(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="MF1">MF1 (Vacuum Pump)</option>
                <option value="MF2">MF2 (EGR Line)</option>
                <option value="MF3">MF3 (BPV Sensors)</option>
                <option value="Machining">Machining Shop</option>
                <option value="Quality">Quality Assurance</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
                5M Impact Category:
              </label>
              <select
                value={p.newCategory}
                onChange={(e) => p.setNewCategory(e.target.value as OpenImpactAction['category'])}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="Man">Man</option>
                <option value="Machine">Machine</option>
                <option value="Material">Material</option>
                <option value="Method">Method</option>
                <option value="Measurement">Measurement</option>
                <option value="Safety">Safety</option>
                <option value="Horizontal Deployment">Horizontal Deployment</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
              Open Impact Point / Action Required: *
            </label>
            <textarea
              required
              rows={3}
              value={p.newDescription}
              onChange={(e) => p.setNewDescription(e.target.value)}
              placeholder="Describe the action item required for 5M impact or horizontal deployment..."
              className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
                Assigned Owner:
              </label>
              <input
                type="text"
                value={p.newOwner}
                onChange={(e) => p.setNewOwner(e.target.value)}
                placeholder="e.g. Rahul Sharma (ITI Operator)"
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
                Target Date:
              </label>
              <input
                type="date"
                value={p.newTargetDate}
                onChange={(e) => p.setNewTargetDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={p.onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs font-bold rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-mono text-xs font-bold rounded-xl shadow-md cursor-pointer"
            >
              Save Action Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface OpenImpactEditModalProps {
  editItem: OpenImpactAction;
  closureStatus: OpenImpactAction['status'];
  setClosureStatus: (s: OpenImpactAction['status']) => void;
  closureActionTaken: string;
  setClosureActionTaken: (v: string) => void;
  closureVerifiedBy: string;
  setClosureVerifiedBy: (v: string) => void;
  onClose: () => void;
  onSaveEdit: (e: React.FormEvent) => void;
}

export function OpenImpactEditModal(p: OpenImpactEditModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div>
            <span className="text-xs font-mono text-amber-400 font-bold block">
              REF: {p.editItem.kaizenSrNo} • {p.editItem.department}
            </span>
            <h3 className="font-mono text-xs font-bold text-white uppercase mt-0.5">
              Update Action Taken & Closure Verification
            </h3>
          </div>
          <button onClick={p.onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={p.onSaveEdit} className="p-6 space-y-4 font-sans text-xs">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-1">
            <span className="text-xs font-mono font-bold text-slate-400 uppercase block">Impact Description:</span>
            <p className="font-bold text-slate-900">{p.editItem.impactDescription}</p>
            <div className="text-xs font-mono text-slate-500 pt-1">
              Assigned Owner: <strong className="text-slate-800">{p.editItem.assignedOwner}</strong> | Target: <strong className="text-slate-800">{p.editItem.targetDate}</strong>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
              Update Closure Status:
            </label>
            <div className="grid grid-cols-3 gap-2 font-mono">
              {(['Open', 'In Progress', 'Closed'] as const).map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => p.setClosureStatus(st)}
                  className={`py-2 rounded-xl text-xs font-black transition cursor-pointer border ${
                    p.closureStatus === st
                      ? 'bg-slate-900 text-amber-400 border-slate-800 shadow-sm'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
              Action Taken & Implementation Details:
            </label>
            <textarea
              rows={3}
              value={p.closureActionTaken}
              onChange={(e) => p.setClosureActionTaken(e.target.value)}
              placeholder="Describe exact physical/documentation actions completed to close this impact item..."
              className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase mb-1">
              Verified By (Auditor / Supervisor):
            </label>
            <input
              type="text"
              value={p.closureVerifiedBy}
              onChange={(e) => p.setClosureVerifiedBy(e.target.value)}
              placeholder="e.g. Amit Mehta (Kaizen Lead)"
              className="w-full bg-slate-50 border border-slate-300 text-slate-900 py-2 px-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={p.onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs font-bold rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold rounded-xl shadow-md cursor-pointer"
            >
              Save Closure Details
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
