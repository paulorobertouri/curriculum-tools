type OutputLocale = 'en-US' | 'pt-BR' | 'es-MX' | 'fr-CA';

const localeGuidance: Record<OutputLocale, string> = {
  'en-US':
    'Output language rule: all natural-language fields in the JSON must be written in English (en-US). Keep enum values and ids unchanged.',
  'pt-BR':
    'Output language rule: all natural-language fields in the JSON must be written in Portuguese (pt-BR). Keep enum values and ids unchanged.',
  'es-MX':
    'Output language rule: all natural-language fields in the JSON must be written in Mexican Spanish (es-MX). Keep enum values and ids unchanged.',
  'fr-CA':
    'Output language rule: all natural-language fields in the JSON must be written in Canadian French (fr-CA). Keep enum values and ids unchanged.',
};

export const getPromptLocaleGuidance = (locale: OutputLocale | undefined) => {
  const safeLocale = locale ?? 'en-US';
  return localeGuidance[safeLocale];
};
