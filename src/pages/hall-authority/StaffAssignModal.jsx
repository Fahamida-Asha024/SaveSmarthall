import React, { useState } from "react";
import { X, Phone, Wrench, CheckCircle2, User } from "lucide-react";
import StatusBadge from "../common/Badge/StatusBadge";
import PriorityBadge from "../common/Badge/PriorityBadge";

export default function StaffAssignModal({ complaint, staffList, onAssign, onClose }) {
  const [selectedStaffId, setSelectedStaffId] = useState(complaint?.assigned_staff_id || null);
  const [instructions, setInstructions] = useState(complaint?.assignment_instructions || "");
  const [expectedCompletion, setExpectedCompletion] = useState(
    complaint?.expected_completion ? complaint.expected_completion.split("T")[0] : ""
  );

  if (!complaint) return null;

  const isReassign = !!complaint.assigned_staff_id;
  const canConfirm = selectedStaffId && expectedCompletion;

  const handleConfirm = () => {
    if (!canConfirm) return;
    onAssign(complaint.id, { staffId: selectedStaffId, instructions, expectedCompletion });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
        
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {isReassign ? "Reassign Work Order" : "Assign Maintenance Work"}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">{complaint.complaint_code}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 px-6 py-4">
          <p className="text-sm font-semibold text-slate-800">{complaint.title}</p>
          <p className="mt-1 text-xs text-slate-500">
            {complaint.student_name} • {complaint.category}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
          </div>
        </div>

        <div className="space-y-4 px-6 py-4">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Select Maintenance Staff
            </p>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              
              {Array.isArray(staffList) && staffList.map((staff) => {
                if (!staff) return null;
                const selected = selectedStaffId === staff.id;
                return (
                  <button
                    key={staff.id}
                    type="button"
                    onClick={() => setSelectedStaffId(staff.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                      selected ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800">{staff.full_name || "Staff Member"}</p>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <Wrench className="h-3 w-3" /> {staff.designation || "Maintenance"}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-slate-400">
                        <Phone className="h-3 w-3" /> {staff.phone || "No phone"}
                      </p>
                    </div>
                    {selected && <CheckCircle2 className="h-5 w-5 shrink-0 text-indigo-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Instructions for the Staff
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={2}
              placeholder="e.g. Check the pipe joint under the sink first..."
              className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-400">
              Expected Completion Date
            </label>
            <input
              type="date"
              value={expectedCompletion}
              onChange={(e) => setExpectedCompletion(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isReassign ? "Confirm Reassignment" : "Confirm Assignment"}
          </button>
        </div>
      </div>
    </div>
  );
}