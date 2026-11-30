import React, { useState } from "react";
import {
  getConfigItems,
  createConfigItem,
  updateConfigItem,
  deleteConfigItem,
} from "../../api/adminApi";
import useFetch from "../../hooks/useFetch";
import ConfigItemList from "./ConfigItemList";
import ConfigFormModal from "./ConfigFormModal";
import ConfirmDialog from "../common/ConfirmDialog";
import Loader from "../common/Loader";
import ErrorState from "../common/ErrorState";
import { useToast } from "../common/Toast";

export default function ConfigManager({
  resource,
  title,
  subtitle,
  showDescription = true,
  deleteTitle,
  deleteNote = "",
}) {
  const toast = useToast();
  const { data: items, loading, error, reload } = useFetch(() => getConfigItems(resource), [resource]);

  const [modalItem, setModalItem] = useState(undefined); // undefined = closed, {} = new, {...} = edit
  const [deleteTarget, setDeleteTarget] = useState(null);

  const run = async (action, successMessage) => {
    try {
      await action();
      toast?.showToast(successMessage, "success");
      reload();
      return true;
    } catch (err) {
      toast?.showToast(err.message, "error");
      return false;
    }
  };

  const handleSave = async (item) => {
    const payload = { name: item.name, description: item.description, active: item.active };
    const ok = item.id
      ? await run(() => updateConfigItem(resource, item.id, payload), "Item updated.")
      : await run(() => createConfigItem(resource, payload), "Item added.");
    if (ok) setModalItem(undefined);
  };

  const handleToggleActive = (item) =>
    run(
      () => updateConfigItem(resource, item.id, { ...item, active: !item.active }),
      `"${item.name}" is now ${item.active ? "inactive" : "active"}.`
    );

  const handleDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    await run(() => deleteConfigItem(resource, target.id), `"${target.name}" was deleted.`);
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !items) return <Loader />;

  return (
    <>
      <ConfigItemList
        title={title}
        subtitle={subtitle}
        items={items || []}
        showDescription={showDescription}
        onAdd={() => setModalItem({})}
        onEdit={setModalItem}
        onToggleActive={handleToggleActive}
        onDelete={setDeleteTarget}
      />

      <ConfigFormModal
        open={modalItem !== undefined}
        initialItem={modalItem}
        showDescription={showDescription}
        onSave={handleSave}
        onClose={() => setModalItem(undefined)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTitle}
        message={`"${deleteTarget?.name}" will be permanently removed. ${deleteNote}`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}