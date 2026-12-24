/**
 * Names in storage that all pages of this origin share. On GitHub Pages these include other
 * projects, so every name has a prefix, and nothing without it may be deleted blindly.
 */
export const STORAGE_PREFIX = 'disinfodesk:';

export const LAST_SEEN_VERSION_KEY = `${STORAGE_PREFIX}last-seen-version`;
export const LANGUAGE_PREFERENCE_KEY = `${STORAGE_PREFIX}language-preference`;
export const LIFETIME_COST_KEY = `${STORAGE_PREFIX}cost-lifetime`;
export const SESSION_COST_KEY = `${STORAGE_PREFIX}cost-session`;
export const RECENT_COMMANDS_KEY = `${STORAGE_PREFIX}recent-commands`;
export const FACT_CHECK_DRAFT_KEY = `${STORAGE_PREFIX}factcheck-draft`;
export const CLAIM_DRAFT_KEY = `${STORAGE_PREFIX}factcheck-claim`;
export const OPENROUTER_PAUSE_KEY = `${STORAGE_PREFIX}openrouter-pause`;
export const OPENROUTER_BUDGET_KEY = `${STORAGE_PREFIX}openrouter-budget`;
export const OPENROUTER_CATALOG_KEY = `${STORAGE_PREFIX}openrouter-catalog`;
export const OPENROUTER_PRIVACY_KEY = `${STORAGE_PREFIX}openrouter-privacy`;
/** Only in the storage of the tab, while the user is at OpenRouter to sign in. */
export const OPENROUTER_SIGN_IN_KEY = `${STORAGE_PREFIX}openrouter-sign-in`;
/** When the last export was written, and when the reminder of it was put off. */
export const LAST_EXPORT_KEY = `${STORAGE_PREFIX}last-export`;
export const REMINDER_PAUSE_KEY = `${STORAGE_PREFIX}backup-reminder-paused`;
/** In both storages: ties the drafts of a tab to the data that "delete all data" removes. */
export const DRAFT_OWNER_KEY = `${STORAGE_PREFIX}draft-owner`;

export const IMAGE_CACHE = 'disinfodesk-images';

/** Names of earlier versions that are specific enough to be ours. */
export const RENAMED_ITEMS: Readonly<Record<string, string>> = {
  disinfodesk_last_seen_version: LAST_SEEN_VERSION_KEY,
  dd_cost_lifetime: LIFETIME_COST_KEY,
  disinfodesk_factcheck_draft_v1: FACT_CHECK_DRAFT_KEY,
};

/** Names of earlier versions that other projects may use as well. */
export const SHARED_ERROR_LOG = 'error_logs';
export const SHARED_CACHES: readonly string[] = ['images-cache', 'transformers-models', 'transformers-cache'];

/** Addresses of the AI models that earlier versions stored in a shared cache. */
export const CACHED_MODELS: readonly string[] = [
  'Xenova/Phi-3-mini-4k-instruct',
  'Xenova/distilbart-cnn-6-6',
  'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
].map((id) => `https://huggingface.co/${id}/`);
