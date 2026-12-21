import { HrCvInput } from '@/common/aiTypes';

const GRADUATION_YEAR_REGEX =
  /\b((?:class of|graduated|graduation|formado em|conclus[aã]o)\s*:?\s*)(?:19|20)\d{2}\b/gi;
const AGE_OR_DOB_REGEX =
  /^\s*(?:age|dob|date of birth|birth\s*date|idade|data de nascimento|gender|g[eê]nero|marital status|estado civil|nationality|nacionalidade)\s*:\s*.+$/gim;
const NAME_LABEL_REGEX =
  /^\s*(?:name|full name|candidate|nome|nombre)\s*:\s*.+$/gim;
const HONORIFIC_REGEX =
  /\b(?:Mr\.?|Mrs\.?|Ms\.?|Miss|Sr\.?|Sra\.?)\s+[A-Z][a-z]+/g;

export const anonymizeCvForBlindScreening = (
  cvText: string,
  alias: string,
): string => {
  const lines = cvText.split(/\r?\n/);
  const firstNonEmptyIndex = lines.findIndex(line => line.trim().length > 0);

  if (firstNonEmptyIndex >= 0) {
    const firstLine = lines[firstNonEmptyIndex].trim();
    const looksLikePersonName =
      firstLine.length <= 48 &&
      /^[A-Za-zÀ-ÖØ-öø-ÿ.'-]+(?:\s+[A-Za-zÀ-ÖØ-öø-ÿ.'-]+){1,3}$/.test(
        firstLine,
      ) &&
      !/\b(resume|curriculum|cv|engineer|developer|manager|summary|profile)\b/i.test(
        firstLine,
      );

    if (looksLikePersonName) {
      lines[firstNonEmptyIndex] = `[${alias}]`;
    }
  }

  return lines
    .join('\n')
    .replace(NAME_LABEL_REGEX, `Candidate: [${alias}]`)
    .replace(AGE_OR_DOB_REGEX, '[BLIND_REDACTED_DEMOGRAPHIC]')
    .replace(GRADUATION_YEAR_REGEX, '$1[YEAR_REDACTED]')
    .replace(HONORIFIC_REGEX, `[${alias}]`);
};

export const prepareHrCvsForScreening = (
  cvs: HrCvInput[],
  blindMode: boolean,
): HrCvInput[] => {
  if (!blindMode) {
    return cvs;
  }

  return cvs.map((cv, index) => {
    const alias = `Candidate #${index + 1}`;
    return {
      ...cv,
      filename: `candidate-${index + 1}.txt`,
      text: anonymizeCvForBlindScreening(cv.text, alias),
    };
  });
};
