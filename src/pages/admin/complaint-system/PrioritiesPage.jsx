import React from "react";
import ConfigManager from "../../../components/admin/ConfigManager";

export default function PrioritiesPage() {
  return (
    <ConfigManager
      resource="priorities"
      title="Priority Levels"
      subtitle="Define the priority levels Hall Authorities use when managing complaints"
      deleteTitle="Delete this priority level?"
    />
  );
}