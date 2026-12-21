import {
  clearCandidateCvDraft,
  isCandidateDraftPersistenceEnabled,
  readCandidateCvDraft,
  saveCandidateCvDraft,
  setCandidateDraftPersistence,
} from '@/common/candidateDraftStorage';

export const loadCandidateCvDraft = () =>
  isCandidateDraftPersistenceEnabled() ? readCandidateCvDraft() : '';

export const isCandidateCvDraftSaved = () =>
  isCandidateDraftPersistenceEnabled();

export const toggleCandidateCvDraftPersistence = (
  enabled: boolean,
  currentCvText?: string,
) => {
  setCandidateDraftPersistence(enabled);
  if (enabled && currentCvText) {
    saveCandidateCvDraft(currentCvText);
  }
};

export const persistCandidateCvDraft = (cvText: string) => {
  if (isCandidateDraftPersistenceEnabled()) {
    saveCandidateCvDraft(cvText);
  }
};

export const removeCandidateCvDraft = () => {
  clearCandidateCvDraft();
};
