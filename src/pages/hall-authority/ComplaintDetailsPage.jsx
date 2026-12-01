import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, UserCog, Ban, Clock, X, Phone, Wrench, CheckCircle2, User } from "lucide-react";

import { getComplaintDetails, getMaintenanceStaff, assignWork, rejectComplaint } from "../../api/hallAuthorityApi";
import RejectComplaintModal from "../../components/hall-authority/RejectComplaintModal";
import useFetch from "../../hooks/useFetch";
import StatusBadge from "../../components/common/Badge/StatusBadge";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import CategoryIcon from "../../components/common/CategoryIcon";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import { useToast } from "../../components/common/Toast";

function LocalAssignModal({ complaint, staffList, onAssign, onClose }) {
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
            <p className="mt-0.5 text-xs text-slate-400">{complaint.complaint_code || "Complaint"}</p>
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

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  
  const { data: complaint, loading, error, reload } = useFetch(() => getComplaintDetails(id), [id]);
  const { data: staffList, loading: staffLoading } = useFetch(() => getMaintenanceStaff(), []);
  
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || staffLoading || !complaint) return <Loader label="Loading details..." />;

   const handleAssign = async (complaintId, data) => {
    try {
      await assignWork(complaintId, data);
      toast?.showToast("Work assigned successfully!", "success");
      setShowAssignModal(false);
      reload(); 
    } catch (err) {
      
      alert("ERROR: " + (err.message || "Failed to assign work."));
    }
  };

  const handleReject = async (_id, reason) => {
    try {
      await rejectComplaint(complaint.id, reason);
      toast?.showToast("Complaint rejected. The student has been notified.", "success");
      setShowRejectModal(false);
      reload();
    } catch (err) {
      alert("ERROR: " + (err.message || "Failed to reject complaint."));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/hall-authority/complaints" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back to Complaints
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <CategoryIcon category={complaint.category} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-400">{complaint.complaint_code}</p>
            <h1 className="mt-0.5 text-lg font-bold text-slate-900">{complaint.title}</h1>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600 leading-relaxed">{complaint.description}</p>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-slate-400">Student Name</p>
            <p className="font-medium text-slate-800">{complaint.student_name}</p>
          </div>
          <div>
            <p className="text-slate-400">Student Phone</p>
            <p className="font-medium text-slate-800">{complaint.student_phone || "N/A"}</p>
          </div>
          <div>
            <p className="text-slate-400">Submitted Date</p>
            <p className="font-medium text-slate-800">
              {new Date(complaint.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {(complaint.status === "Pending" || complaint.status === "Assigned") && (
        <div className="flex justify-end gap-3">
          {complaint.status === "Pending" && (
            <button
              onClick={() => setShowRejectModal(true)}
              className="flex items-center gap-2 rounded-lg border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <Ban className="h-4 w-4" /> Reject
            </button>
          )}
          
          <button 
            onClick={() => setShowAssignModal(true)}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <UserCog className="h-4 w-4" /> 
            {complaint.assigned_staff_id ? "Reassign Staff" : "Assign Staff"}
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Clock className="h-4 w-4" /> History
        </h2>
        <div className="relative border-l border-slate-200 ml-3 space-y-6">
          <div className="relative">
            <span className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-100 ring-4 ring-white">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
            </span>
            <p className="text-sm font-medium text-slate-800">Complaint Submitted</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {new Date(complaint.created_at).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {showRejectModal && (
        <RejectComplaintModal
          complaint={{ ...complaint, id: complaint.complaint_code || complaint.id }}
          onReject={handleReject}
          onClose={() => setShowRejectModal(false)}
        />
      )}

      {showAssignModal && (
        <LocalAssignModal
          complaint={complaint}
          staffList={staffList || []}
          onAssign={handleAssign}
          onClose={() => setShowAssignModal(false)}
        />
      )}
    </div>
  );
}