import { clearAiConfig } from '@/common/aiConfigStorage';
import {
  clearCandidateCvDraft,
  setCandidateDraftPersistence,
} from '@/common/candidateDraftStorage';
import { clearEvaluationRuns } from '@/common/evaluationHarnessStorage';
import { clearHrDecisions } from '@/common/hrDecisionsStorage';
import { clearReviewHistory } from '@/common/reviewHistoryStorage';

export const clearAllLocalData = () => {
  clearAiConfig();
  clearCandidateCvDraft();
  setCandidateDraftPersistence(false);
  clearHrDecisions();
  clearEvaluationRuns();
  clearReviewHistory();
};
