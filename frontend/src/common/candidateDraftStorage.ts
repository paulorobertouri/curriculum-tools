export const CANDIDATE_DRAFT_STORAGE_KEY = 'curriculum-tools.candidateDraft.v1';
export const CANDIDATE_DRAFT_PERSIST_KEY =
  'curriculum-tools.candidateDraftPersist.v1';

export const isCandidateDraftPersistenceEnabled = (
  storage: Storage = window.localStorage,
): boolean => {
  return storage.getItem(CANDIDATE_DRAFT_PERSIST_KEY) === 'true';
};

export const setCandidateDraftPersistence = (
  enabled: boolean,
  storage: Storage = window.localStorage,
) => {
  if (enabled) {
    storage.setItem(CANDIDATE_DRAFT_PERSIST_KEY, 'true');
  } else {
    storage.removeItem(CANDIDATE_DRAFT_PERSIST_KEY);
    storage.removeItem(CANDIDATE_DRAFT_STORAGE_KEY);
  }
};

export const readCandidateCvDraft = (
  storage: Storage = window.localStorage,
): string => {
  return storage.getItem(CANDIDATE_DRAFT_STORAGE_KEY) ?? '';
};

export const saveCandidateCvDraft = (
  cvText: string,
  storage: Storage = window.localStorage,
) => {
  storage.setItem(CANDIDATE_DRAFT_STORAGE_KEY, cvText);
};

export const clearCandidateCvDraft = (
  storage: Storage = window.localStorage,
) => {
  storage.removeItem(CANDIDATE_DRAFT_STORAGE_KEY);
};
