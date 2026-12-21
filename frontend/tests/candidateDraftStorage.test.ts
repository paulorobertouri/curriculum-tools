import { describe, expect, it } from 'vitest';

import {
  clearCandidateCvDraft,
  isCandidateDraftPersistenceEnabled,
  readCandidateCvDraft,
  saveCandidateCvDraft,
  setCandidateDraftPersistence,
} from '@/common/candidateDraftStorage';

describe('candidateDraftStorage', () => {
  it('returns empty string and disabled persistence by default', () => {
    const storage = window.localStorage;
    storage.clear();

    expect(isCandidateDraftPersistenceEnabled(storage)).toBe(false);
    expect(readCandidateCvDraft(storage)).toBe('');
  });

  it('saves, reads, and clears CV text', () => {
    const storage = window.localStorage;
    storage.clear();

    setCandidateDraftPersistence(true, storage);
    expect(isCandidateDraftPersistenceEnabled(storage)).toBe(true);

    saveCandidateCvDraft('My CV content', storage);
    expect(readCandidateCvDraft(storage)).toBe('My CV content');

    clearCandidateCvDraft(storage);
    expect(readCandidateCvDraft(storage)).toBe('');
  });

  it('removes stored CV draft when persistence is disabled', () => {
    const storage = window.localStorage;
    storage.clear();

    setCandidateDraftPersistence(true, storage);
    saveCandidateCvDraft('My CV content', storage);
    setCandidateDraftPersistence(false, storage);

    expect(isCandidateDraftPersistenceEnabled(storage)).toBe(false);
    expect(readCandidateCvDraft(storage)).toBe('');
  });
});
