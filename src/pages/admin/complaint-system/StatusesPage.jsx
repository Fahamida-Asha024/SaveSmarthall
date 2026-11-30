import React from "react";
import ConfigManager from "../../../components/admin/ConfigManager";

export default function StatusesPage() {
  return (
    <ConfigManager
      resource="statuses"
      title="Complaint Statuses"
      subtitle="Configure the workflow statuses available across the system"
      showDescription={false}
      deleteTitle="Delete this status?"
      deleteNote="Complaints currently in this status should be migrated first."
    />
  );
}