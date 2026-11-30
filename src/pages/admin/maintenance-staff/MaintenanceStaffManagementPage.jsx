import React from "react";
import UserManagementView from "../../../components/admin/UserManagementView";

export default function MaintenanceStaffManagementPage() {
  return (
    <UserManagementView
      fixedRole="Maintenance Staff"
      title="Maintenance Staff Management"
      subtitle="Manage maintenance staff accounts"
      createLabel="Create Maintenance Staff"
      emptyTitle="No maintenance staff found"
      deleteWarning="Any active work orders assigned to them should be reassigned first."
    />
  );
}