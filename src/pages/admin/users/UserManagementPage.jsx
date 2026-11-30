import React from "react";
import UserManagementView from "../../../components/admin/UserManagementView";

export default function UserManagementPage() {
  return (
    <UserManagementView
      title="User Management"
      subtitle="Manage all users across the system"
      createLabel="Create User"
      emptyTitle="No users found"
    />
  );
}