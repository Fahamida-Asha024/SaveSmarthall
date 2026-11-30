import { pool } from "../config/db.js";
import { DEFAULT_SETTINGS } from "./constants.js";

// Saved value + default merge, tai notun field add korle o kaj kore
export async function getSettings() {
  const [rows] = await pool.query("SELECT value FROM settings WHERE `key` = 'system'");
  let saved = rows[0]?.value || {};
  if (typeof saved === "string") saved = JSON.parse(saved);
  return {
    complaint: { ...DEFAULT_SETTINGS.complaint, ...saved.complaint },
    account: { ...DEFAULT_SETTINGS.account, ...saved.account },
    notification: { ...DEFAULT_SETTINGS.notification, ...saved.notification },
  };
}

export async function saveSettings(value) {
  await pool.query(
    "INSERT INTO settings (`key`, value) VALUES ('system', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)",
    [JSON.stringify(value)]
  );
}