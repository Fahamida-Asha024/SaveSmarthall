import React from "react";
import ConfigManager from "../../../components/admin/ConfigManager";

export default function CategoriesPage() {
  return (
    <ConfigManager
      resource="categories"
      title="Complaint Categories"
      subtitle="Manage the categories students can select when submitting a complaint"
      deleteTitle="Delete this category?"
      deleteNote="Complaints already using it are unaffected."
    />
  );
}