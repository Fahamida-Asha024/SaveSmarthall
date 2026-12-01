export const ROLES = ["Student", "Hall Authority", "Maintenance Staff", "Admin"];
export const STATUSES = ["Active", "Inactive"];
export const CONFIG_RESOURCES = ["categories", "priorities", "statuses"];

export const DEFAULT_SETTINGS = {
  complaint: {
    maxAttachments: 5,
    maxFileSizeMb: 5,
    allowedFormats: "JPG, PNG",
    allowReopening: true,
    reopenWindowDays: 7,
  },
  account: {
    minPasswordLength: 8,
    requireEmailVerification: true,
    autoActivateAccounts: false,
    sessionTimeoutMinutes: 10080,
  },
  notification: { emailNotifications: true, inAppNotifications: true },
};