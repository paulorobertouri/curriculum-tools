import { CandidateReview } from '@/common/aiTypes';

export const REVIEW_HISTORY_STORAGE_KEY = 'curriculum-tools.reviewHistory.v1';
const MAX_HISTORY_ENTRIES = 10;

export type CandidateReviewHistoryEntry = {
  id: string;
  jobTitle: string;
  jobDescription: string;
  cvText: string;
  providerLabel: string;
  model: string;
  savedAt: string;
  review: CandidateReview;
};

const isHistoryEntry = (
  value: unknown,
): value is CandidateReviewHistoryEntry => {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<CandidateReviewHistoryEntry>;
  return (
    typeof item.id === 'string' &&
    typeof item.jobTitle === 'string' &&
    typeof item.savedAt === 'string' &&
    typeof item.review === 'object' &&
    item.review !== null
  );
};

export const readReviewHistory = (
  storage: Storage = globalThis.localStorage,
): CandidateReviewHistoryEntry[] => {
  const raw = storage.getItem(REVIEW_HISTORY_STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isHistoryEntry);
  } catch {
    return [];
  }
};

export const saveReviewHistoryEntry = (
  entry: CandidateReviewHistoryEntry,
  storage: Storage = globalThis.localStorage,
): CandidateReviewHistoryEntry[] => {
  const current = readReviewHistory(storage);
  const next = [entry, ...current.filter(item => item.id !== entry.id)].slice(
    0,
    MAX_HISTORY_ENTRIES,
  );
  storage.setItem(REVIEW_HISTORY_STORAGE_KEY, JSON.stringify(next));
  return next;
};

export const clearReviewHistory = (
  storage: Storage = globalThis.localStorage,
) => {
  storage.removeItem(REVIEW_HISTORY_STORAGE_KEY);
};
