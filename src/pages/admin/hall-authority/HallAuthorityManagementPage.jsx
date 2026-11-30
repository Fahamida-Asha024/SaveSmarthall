import React from "react";
import UserManagementView from "../../../components/admin/UserManagementView";

export default function HallAuthorityManagementPage() {
  return (
    <UserManagementView
      fixedRole="Hall Authority"
      title="Hall Authority Management"
      subtitle="Manage hall authorities and their assigned halls"
      createLabel="Create Hall Authority"
      emptyTitle="No hall authorities found"
      deleteWarning="Their hall will need a new assigned authority."
    />
  );
}