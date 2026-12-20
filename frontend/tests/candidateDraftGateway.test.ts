import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isCandidateCvDraftSaved,
  loadCandidateCvDraft,
  persistCandidateCvDraft,
  removeCandidateCvDraft,
  toggleCandidateCvDraftPersistence,
} from '@/features/reviewer/candidateDraftGateway';

const state = { enabled: false };

vi.mock('@/common/candidateDraftStorage', () => ({
  isCandidateDraftPersistenceEnabled: vi.fn(() => state.enabled),
  setCandidateDraftPersistence: vi.fn((enabled: boolean) => {
    state.enabled = enabled;
  }),
  readCandidateCvDraft: vi.fn(() => 'stored draft'),
  saveCandidateCvDraft: vi.fn(),
  clearCandidateCvDraft: vi.fn(),
}));

describe('candidateDraftGateway', () => {
  beforeEach(() => {
    state.enabled = false;
    vi.clearAllMocks();
  });

  it('does not load or persist draft when opt-in persistence is disabled', async () => {
    const storage = await import('@/common/candidateDraftStorage');

    expect(isCandidateCvDraftSaved()).toBe(false);
    expect(loadCandidateCvDraft()).toBe('');
    persistCandidateCvDraft('private cv');

    expect(storage.readCandidateCvDraft).not.toHaveBeenCalled();
    expect(storage.saveCandidateCvDraft).not.toHaveBeenCalled();
  });

  it('loads and persists candidate draft when opt-in persistence is enabled', async () => {
    const storage = await import('@/common/candidateDraftStorage');
    toggleCandidateCvDraftPersistence(true, 'initial draft');

    expect(storage.setCandidateDraftPersistence).toHaveBeenCalledWith(true);
    expect(storage.saveCandidateCvDraft).toHaveBeenCalledWith('initial draft');

    expect(loadCandidateCvDraft()).toBe('stored draft');
    persistCandidateCvDraft('updated draft');
    expect(storage.saveCandidateCvDraft).toHaveBeenCalledWith('updated draft');
  });

  it('clears draft through storage boundary', async () => {
    const storage = await import('@/common/candidateDraftStorage');

    removeCandidateCvDraft();
    expect(storage.clearCandidateCvDraft).toHaveBeenCalledTimes(1);
  });
});
