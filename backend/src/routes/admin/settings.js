import { Router } from "express";
import { getSettings, saveSettings } from "../../utils/settings.js";
import asyncHandler from "../../utils/asyncHandler.js";
import HttpError from "../../utils/HttpError.js";
import { logAction } from "../../utils/audit.js";

const router = Router();

function int(obj, key, min, max, label) {
  const n = Number(obj?.[key]);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${label} must be a whole number between ${min} and ${max}.`);
  }
  return n;
}
const bool = (obj, key) => !!obj?.[key];

/** GET /admin/settings */
router.get("/", asyncHandler(async (_req, res) => res.json(await getSettings())));

/** PUT /admin/settings   body: same shape as GET */
router.put(
  "/",
  asyncHandler(async (req, res) => {
    const { complaint, account, notification } = req.body || {};
    if (!complaint || !account || !notification) {
      throw new HttpError(400, "complaint, account and notification sections are required.");
    }
    const allowedFormats = String(complaint.allowedFormats || "").trim();
    if (!allowedFormats) throw new HttpError(400, "Allowed formats cannot be empty.");

    await saveSettings({
      complaint: {
        maxAttachments: int(complaint, "maxAttachments", 1, 20, "Max attachments"),
        maxFileSizeMb: int(complaint, "maxFileSizeMb", 1, 50, "Max file size"),
        allowedFormats,
        allowReopening: bool(complaint, "allowReopening"),
        reopenWindowDays: int(complaint, "reopenWindowDays", 1, 90, "Reopen window"),
      },
      account: {
        minPasswordLength: int(account, "minPasswordLength", 6, 64, "Minimum password length"),
        requireEmailVerification: bool(account, "requireEmailVerification"),
        autoActivateAccounts: bool(account, "autoActivateAccounts"),
        sessionTimeoutMinutes: int(account, "sessionTimeoutMinutes", 5, 10080, "Session timeout"),
      },
      notification: {
        emailNotifications: bool(notification, "emailNotifications"),
        inAppNotifications: bool(notification, "inAppNotifications"),
      },
    });
    await logAction(req, "Settings Updated", "system", "Updated system settings");
    res.json(await getSettings());
  })
);

export default router;