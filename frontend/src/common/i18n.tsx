/* eslint-disable react-refresh/only-export-components */
import { ReactNode, createContext, useContext, useMemo, useState } from 'react';

export type Locale = 'en-US' | 'pt-BR' | 'es-MX' | 'fr-CA';

type Dictionary = Record<string, string>;

const LOCALE_STORAGE_KEY = 'curriculum-tools.locale.v1';
const DEFAULT_LOCALE: Locale = 'en-US';

const dictionaries: Record<Locale, Dictionary> = {
  'en-US': {
    'common.cancel': 'Cancel',
    'language.label': 'Language',
    'language.option.en': 'English (US)',
    'language.option.pt': 'Portuguese (Brazil)',
    'language.option.es': 'Spanish (Mexico)',
    'language.option.fr': 'French (Canada)',
    'app.kicker': 'Curriculum Tools',
    'app.badge': 'Browser-first workflow',
    'app.navLabel': 'Main tools',
    'app.title': 'AI tools for candidates and HR',
    'app.subtitle':
      'Review one CV against a role, or rank many CVs against one job description. Content is sent only when you click Process.',
    'app.tab.candidate': 'Candidate',
    'app.tab.hr': 'HR',
    'app.tab.quality': 'Quality',
    'app.toolIntro.title': 'Tool guide',
    'app.toolIntro.toggle': 'Show steps',
    'app.toolIntro.candidateTitle': 'Candidate CV Reviewer',
    'app.toolIntro.candidateDescription':
      'Analyze one CV against one role and get practical improvements, rewritten content, and interview preparation guidance.',
    'app.toolIntro.candidateSteps':
      'Step 1: add role context. Step 2: upload or paste CV text. Step 3: process and review score, gaps, and toolkit outputs.',
    'app.toolIntro.hrTitle': 'HR CV Ranking',
    'app.toolIntro.hrDescription':
      'Evaluate multiple CVs for one role, compare ranked candidates, and capture hiring decisions with notes and tags.',
    'app.toolIntro.hrSteps':
      'Step 1: add role context. Step 2: upload several CV files. Step 3: process ranking, compare candidates, and export results.',
    'app.toolIntro.qualityTitle': 'Quality Evaluation Harness',
    'app.toolIntro.qualityDescription':
      'Run fixed fixture packs to track prompt quality, score drift, and ranking stability across runs.',
    'app.toolIntro.qualitySteps':
      'Run fixture packs after prompt or model changes and monitor score spread, average deltas, and rank swaps.',
    'app.privacy':
      'Key storage: {storage}. CV content is sent directly from this browser to {provider} only after Process is clicked. {redaction}',
    'provider.setup.badge': 'Browser-first AI setup',
    'provider.setup.title': 'Curriculum Tools',
    'provider.setup.subtitle':
      'Connect OpenAI, Gemini, Claude, Amazon Bedrock, DeepSeek, or an OpenAI-compatible local endpoint before reviewing CVs or ranking candidates.',
    'provider.setup.privacy':
      'API keys stay in memory by default and are never written to browser storage unless you opt in. CV text is sent directly from this browser to your selected provider only when you click Process.',
    'provider.setup.provider': 'Provider',
    'provider.setup.region': 'AWS region',
    'provider.setup.baseUrl': 'Endpoint base URL',
    'provider.setup.baseUrlOptional': 'CORS proxy / gateway URL (optional)',
    'provider.setup.key': 'API key',
    'provider.setup.keyOptional': 'API key (optional)',
    'provider.setup.model': 'Model',
    'provider.setup.placeholder': 'Paste your provider key',
    'provider.setup.placeholderOptional':
      'Optional: paste a key for endpoints that require authentication',
    'provider.setup.validation': 'Enter an API key and model before testing.',
    'provider.setup.validationModel': 'Enter a model before testing.',
    'provider.setup.validationUrl':
      'Enter a valid http:// or https:// endpoint URL.',
    'provider.setup.fetchModels': 'Fetch models',
    'provider.setup.fetchingModels': 'Fetching models...',
    'provider.setup.modelsUnsupported':
      'Model listing is not available for this provider.',
    'provider.setup.modelsEmpty':
      'No models were returned by this provider endpoint.',
    'provider.setup.modelsFetched': '{count} models fetched.',
    'provider.setup.storageMode.label': 'API key storage',
    'provider.setup.storageMode.memory':
      'Memory only (recommended, cleared on reload)',
    'provider.setup.storageMode.session': 'This browser tab (sessionStorage)',
    'provider.setup.storageMode.local':
      'Remember on this browser (localStorage)',
    'provider.setup.tryDemo': 'Try Demo Mode',
    'provider.setup.tryDemoHint':
      'Explore sample reviews and rankings with no API key.',
    'provider.setup.risk.title': 'Connection notice:',
    'provider.setup.risk.claude':
      'Direct browser calls to Anthropic send the anthropic-dangerous-direct-browser-access header. Use a personal key on a trusted device and prefer memory-only storage.',
    'provider.setup.risk.bedrock':
      'Amazon Bedrock uses Bearer token API keys against the Converse API. Because native AWS Bedrock endpoints do not enable browser CORS headers, provide an API Gateway or proxy URL for browser access.',
    'provider.setup.risk.openaiCompatible':
      'Works with local servers (Ollama, LM Studio, vLLM) or OpenRouter. Ensure your server allows CORS from this origin.',
    'provider.setup.testing': 'Testing provider',
    'provider.setup.submit': 'Test and Save',
    'provider.setup.feature.browser': 'Browser-first',
    'provider.setup.feature.browserValue': 'No backend required',
    'provider.setup.feature.storage': 'Memory by default',
    'provider.setup.feature.storageValue': 'Opt-in browser storage',
    'provider.setup.feature.direct': 'Direct provider calls',
    'provider.setup.feature.directValue': 'Triggered on Process',
    'provider.setup.redaction.label': 'Redact sensitive data before API calls',
    'provider.setup.redaction.help':
      'Removes full name labels, email, document IDs, address labels, phone numbers, and URLs from prompts before sending.',
    'provider.status.connected': '{provider} connected',
    'provider.status.saved': 'Provider tested and saved.',
    'provider.status.testing': 'Testing',
    'provider.status.retest': 'Retest',
    'provider.status.edit': 'Edit',
    'provider.status.clear': 'Clear',
    'provider.status.clearAllData': 'Clear all local data',
    'provider.status.allDataCleared':
      'All locally stored keys, CV drafts, HR decisions, and harness runs were removed.',
    'provider.status.cleared': 'Provider config cleared.',
    'provider.status.failed': 'Provider retest failed.',
    'provider.status.noKey': 'No API key',
    'provider.status.storage.memory': 'Memory only',
    'provider.status.storage.session': 'Session storage',
    'provider.status.storage.local': 'Local storage',
    'provider.status.demoActive': 'Demo mode active',
    'provider.status.demoDescription':
      'Using offline sample reviews and rankings. Connect a provider to analyze your own CVs.',
    'provider.status.connectReal': 'Connect provider',
    'provider.status.redactionOn': 'Sensitive data redaction: enabled',
    'provider.status.redactionOff': 'Sensitive data redaction: disabled',
    'provider.redaction.enabled': 'Sensitive data redaction is enabled.',
    'provider.redaction.disabled':
      'Sensitive data redaction is disabled; prompts are sent as-is.',
    'app.undoClear.message':
      'Provider config cleared. You can undo this action for a few seconds.',
    'app.undoClear.action': 'Undo clear',
    'candidate.eyebrow': 'Candidate',
    'candidate.title': 'CV Reviewer',
    'candidate.description':
      'Review one CV against a target role and receive clear strengths, gaps, and rewrite suggestions.',
    'candidate.loadSample': 'Load sample',
    'candidate.jobTitle': 'Job title',
    'candidate.jobDescription': 'Job description',
    'candidate.upload': 'Upload CV',
    'candidate.uploadHint':
      'Supported files: .txt, .pdf, and .docx (up to 10 MB).',
    'candidate.dropzoneHint':
      'Drag and drop a file here or paste CV text directly below.',
    'candidate.draft.persist': 'Remember CV draft in this browser (opt-in)',
    'candidate.draft.clear': 'Clear CV text',
    'candidate.cvText': 'CV text',
    'candidate.extracting': 'Extracting {filename}',
    'candidate.ready': '{filename} is ready',
    'candidate.extractError': 'Could not extract text from this file.',
    'hr.extractError': 'Could not extract text from this file.',
    'candidate.validation':
      'Add job title, job description, and CV text before processing.',
    'candidate.processError': 'Could not process this CV.',
    'candidate.processing': 'Processing',
    'candidate.process': 'Process',
    'candidate.processHint':
      'Content is sent only when you click Process. Review result quality before using it externally.',
    'candidate.resultTitle': 'Review Result',
    'candidate.resultEmpty':
      'Run a CV review to see score, gaps, and concrete recommendations.',
    'result.score': 'Score',
    'result.noItems': 'No items returned.',
    'result.loading': 'Processing result',
    'result.ready': 'Analysis complete',
    'export.json': 'Export JSON',
    'export.csv': 'Export CSV',
    'export.text': 'Export text',
    'export.markdown': 'Export Markdown',
    'export.print': 'Print / Save PDF',
    'candidate.includeToolkit':
      'Generate Career Toolkit (rewritten CV, cover letter, interview Q&A)',
    'candidate.previewPrompt': 'Preview prompt',
    'candidate.estimatedCost': 'Est. run cost: {cost}.',
    'candidate.toolkit.onDemandTitle': 'Career Toolkit not generated yet',
    'candidate.toolkit.onDemandHint':
      'Generate a tailored rewritten CV, cover letter, and mock interview Q&A on demand using the current role and CV.',
    'candidate.toolkit.generate': 'Generate Career Toolkit',
    'candidate.history.title': 'Recent reviews (local)',
    'candidate.history.restore': 'Load',
    'hr.candidate.showDetails': 'Details',
    'hr.candidate.hideDetails': 'Hide details',
    'hr.blindMode.label': 'Blind screening mode (reduce bias)',
    'hr.blindMode.help':
      'Anonymizes candidate names, graduation years, and demographic lines before AI evaluation and hides identities until revealed.',
    'hr.blindMode.badge': 'Blind mode',
    'hr.blindMode.reveal': 'Reveal identities',
    'hr.blindMode.hide': 'Hide identities',
    'candidate.summaryChart': 'Fit Metrics',
    'candidate.metric.overall': 'Overall score',
    'candidate.metric.strengths': 'Strength signals',
    'candidate.metric.gaps': 'Gap signals',
    'candidate.metric.recommendations': 'Actionability',
    'candidate.metric.evidenceCoverage': 'Evidence coverage',
    'candidate.metric.interviewReadiness': 'Interview readiness',
    'candidate.list.strengths': 'Strengths',
    'candidate.list.concerns': 'Concerns',
    'candidate.list.gaps': 'Gaps',
    'candidate.list.recommendations': 'Recommendations',
    'candidate.list.rewritten': 'Rewritten bullets',
    'candidate.list.rewrittenCv': 'Rewritten CV',
    'candidate.list.coverLetter': 'Cover letter',
    'candidate.list.interviewQa': 'Interview questions and suggested answers',
    'candidate.interview.suggestedAnswer': 'Suggested answer',
    'hr.eyebrow': 'HR',
    'hr.title': 'CV Ranking',
    'hr.description':
      'Rank multiple CVs for one role, review evidence and concerns, and keep decision notes for each candidate.',
    'hr.loadSample': 'Load sample batch',
    'hr.upload': 'CV files',
    'hr.uploadHint':
      'Upload several CVs (.txt, .pdf, .docx up to 10 MB each) to build a shortlist.',
    'hr.dropzoneHint':
      'Drag and drop files here. Invalid files are skipped while valid files still run.',
    'hr.extracting': 'Extracting files...',
    'hr.ready': 'ready',
    'hr.validation':
      'Add job title, job description, and at least one valid CV.',
    'hr.processError': 'Could not rank these CVs.',
    'hr.processing': 'Processing...',
    'hr.batchProcessing': 'Processing candidate {index} of {total}...',
    'hr.process': 'Process',
    'hr.processHint':
      'Each candidate is evaluated separately with bounded concurrency to improve consistency and resilience.',
    'hr.resultTitle': 'Ranking Result',
    'hr.rankList': 'Ranked Candidates',
    'hr.resultEmpty': 'Upload CVs and process them to see a ranked shortlist.',
    'hr.recommendation': 'Recommendation',
    'hr.recommendationDistribution': 'Recommendation distribution',
    'hr.recommendation.strong_yes': 'Strong yes',
    'hr.recommendation.yes': 'Yes',
    'hr.recommendation.maybe': 'Maybe',
    'hr.recommendation.no': 'No',
    'hr.dashboard.title': 'Ranking Metrics',
    'hr.dashboard.count': 'Candidates ranked',
    'hr.dashboard.average': 'Average score',
    'hr.dashboard.max': 'Top score',
    'hr.dashboard.min': 'Lowest score',
    'hr.dashboard.topCandidate': 'Top candidate',
    'hr.dashboard.median': 'Median score',
    'hr.dashboard.deviation': 'Score deviation',
    'hr.dashboard.yesRate': 'Yes or better',
    'hr.dashboard.comparison': 'Average vs top candidate',
    'hr.dashboard.comparisonHint':
      'The top candidate sets the benchmark (10.0) while the average reflects general pool quality.',
    'hr.dashboard.spread': 'Score spread',
    'hr.list.interviewQuestions': 'Interview questions',
    'hr.matrix.eyebrow': 'Screening Matrix',
    'hr.matrix.action': 'Compare',
    'hr.matrix.title': 'Candidate Side-by-Side Comparison',
    'hr.matrix.overlaps': 'Score Overlaps',
    'hr.matrix.metrics': 'Evaluation Metrics',
    'hr.matrix.fitScore': 'Overall Fit Score',
    'hr.matrix.confidence': 'Confidence Level',
    'hr.matrix.readiness': 'Interview Readiness',
    'hr.matrix.readinessValue': '{count} questions',
    'hr.matrix.unsupportedTitle': 'Unsupported Claims',
    'hr.matrix.unsupportedDescription':
      'CV lacks direct semantic evidence for {count} statements.',
    'scorecard.title': 'Scorecard',
    'scorecard.subtitle': 'Multi-dimensional Assessment',
    'scorecard.fit': 'Fit',
    'scorecard.fitDescription':
      'Weighted match from AI score, evidence, and keyword overlap.',
    'scorecard.completeness': 'Completeness',
    'scorecard.completenessDescription':
      'How many output sections the AI populated.',
    'scorecard.risk': 'Safety',
    'scorecard.riskDescription':
      'Inverted risk: fewer gaps and unsupported claims = higher.',
    'scorecard.interviewReadiness': 'Interview',
    'scorecard.interviewReadinessDescription':
      'Q&A, cover letter, rewritten CV, and bullet coverage.',
    'skillGap.title': 'Skill analysis',
    'skillGap.subtitle': 'Keyword Gap Analysis',
    'skillGap.matchRate': 'Keyword match rate',
    'skillGap.matched': 'Matched',
    'skillGap.missing': 'Missing',
    'skillGap.bonus': 'Bonus skills',
    'skillGap.categoryBreakdown': 'Category breakdown',
    'skillGap.technical': 'Technical',
    'skillGap.soft': 'Soft skills',
    'hr.pipeline.title': 'Pipeline Analytics',
    'hr.pipeline.scoreDistribution': 'Score Distribution',
    'hr.pipeline.interviewFunnel': 'Interview Funnel',
    'hr.pipeline.shortlistEfficiency': 'Shortlist efficiency',
    'hr.pipeline.strengthDiversity': 'Strength diversity',
    'hr.pipeline.topConcerns': 'Top concerns',
    'hr.pipeline.candidates': 'candidates',
    'hr.pipeline.cumulative': 'cumulative',
    'quality.title': 'Quality',
    'quality.subtitle': 'Evaluation Harness',
    'quality.description':
      'Validate prompt quality and ranking stability using fixed benchmark fixtures. This helps detect score drift and ranking volatility after prompt or model changes.',
    'quality.demoRequiresProvider':
      'Connect a live AI provider to run the Quality Evaluation Harness.',
    'quality.howToUse': 'How to use this tool',
    'quality.step1': '1) Run fixtures after changing prompts/models.',
    'quality.step2': '2) Review average deltas and rank swaps.',
    'quality.step3':
      '3) Investigate warnings before relying on outputs in production hiring flows.',
    'quality.runFixtures': 'Run fixture pack',
    'quality.runningFixtures': 'Running fixtures',
    'quality.runsStored': 'Runs stored',
    'quality.candidateAvgDelta': 'Candidate avg delta',
    'quality.hrRankSwaps': 'HR rank swaps',
    'quality.promptQualityDeltas': 'Prompt quality deltas',
    'quality.candidateAvg': 'Candidate avg',
    'quality.hrAvg': 'HR avg',
    'quality.scoreDriftMonitor': 'Score drift monitor',
    'quality.lastRun': 'Last run',
    'quality.warning': 'warning',
    'quality.fixtureHistory': 'Fixture score history',
    'quality.timing': 'Duration',
    'candidate.tab.overview': 'Overview',
    'candidate.tab.toolkit': 'Career Toolkit',
    'candidate.rerunDiff': 'Rerun diff',
    'candidate.scoreDelta': 'Score delta',
    'candidate.strengthItems': 'Strength items',
    'candidate.gapItems': 'Gap items',
    'candidate.quality.reliabilityChecks': 'Reliability checks',
    'candidate.quality.unsupportedGuard': 'Unsupported-claim guard',
    'candidate.quality.allVerified': 'All claims verified with CV data.',
    'candidate.quality.unsupportedClaims':
      'Lacks semantic evidence for {count} statements.',
    'quality.table.fixture': 'Fixture',
    'quality.table.latestScore': 'Latest Score',
    'quality.table.avgScore': 'Avg Score',
    'quality.table.drift': 'Drift',
    'quality.table.history': 'History',
    'quality.table.latestAvg': 'Latest Avg',
    'quality.table.overallAvg': 'Overall Avg',
    'quality.details.promptVersions': 'Prompt versions',
    'quality.details.evidenceCoverage': 'Evidence coverage',
    'quality.details.rankOrder': 'Latest rank order',
    'candidate.interview.noQuestions': 'No interview questions found',
    'candidate.interview.eyebrow': 'Interactive practice',
    'candidate.interview.title': 'Mock Interview Q&A Simulator',
    'candidate.interview.questionPrefix': 'Q',
    'candidate.interview.noneMatching': 'None matching',
    'candidate.interview.fullyMatched': 'Fully matched!',
    'candidate.interview.yourResponse': 'Your response',
    'candidate.interview.placeholder':
      'Type your answer here to compare with the suggested approach...',
    'candidate.interview.checkApproach': 'Check approach',
    'candidate.interview.reset': 'Reset',
    'candidate.interview.suggestedStrategy': 'Suggested Strategy',
    'candidate.interview.contentMatch': 'Content Match: {score}%',
    'candidate.playground.eyebrow': 'Playground',
    'candidate.playground.title': 'Resume Bullet Enhancer',
    'candidate.playground.reset': 'Reset bullet',
    'candidate.playground.step1': '1. Select a strength from review',
    'candidate.playground.step2': '2. Refine and polish',
    'candidate.playground.suggestions': 'AI Suggestions',
    'candidate.playground.copyHint':
      'Copy this to your resume to quantify impact.',
  },
  'pt-BR': {
    'common.cancel': 'Cancelar',
    'language.label': 'Idioma',
    'language.option.en': 'Inglês (EUA)',
    'language.option.pt': 'Português (Brasil)',
    'language.option.es': 'Espanhol (México)',
    'language.option.fr': 'Francês (Canadá)',
    'app.kicker': 'Curriculum Tools',
    'app.badge': 'Fluxo direto no navegador',
    'app.navLabel': 'Ferramentas principais',
    'app.title': 'Ferramentas de IA para candidatos e RH',
    'app.subtitle':
      'Analise um CV para uma vaga ou classifique vários CVs para uma descrição de trabalho. O conteúdo só é enviado quando você clica em Processar.',
    'app.tab.candidate': 'Candidato',
    'app.tab.hr': 'RH',
    'app.tab.quality': 'Qualidade',
    'app.toolIntro.title': 'Guia da ferramenta',
    'app.toolIntro.toggle': 'Ver passos',
    'app.toolIntro.candidateTitle': 'Revisor de CV do Candidato',
    'app.toolIntro.candidateDescription':
      'Analise um CV para uma vaga e receba melhorias práticas, conteúdo reescrito e orientação para entrevista.',
    'app.toolIntro.candidateSteps':
      'Passo 1: informe o contexto da vaga. Passo 2: envie ou cole o texto do CV. Passo 3: processe e revise nota, lacunas e toolkit.',
    'app.toolIntro.hrTitle': 'Ranking de CVs para RH',
    'app.toolIntro.hrDescription':
      'Avalie vários CVs para uma vaga, compare candidatos ranqueados e registre decisões com notas e tags.',
    'app.toolIntro.hrSteps':
      'Passo 1: informe o contexto da vaga. Passo 2: envie vários CVs. Passo 3: processe o ranking, compare candidatos e exporte resultados.',
    'app.toolIntro.qualityTitle': 'Harness de Avaliação de Qualidade',
    'app.toolIntro.qualityDescription':
      'Execute pacotes fixos para acompanhar qualidade de prompt, desvio de nota e estabilidade de ranking.',
    'app.toolIntro.qualitySteps':
      'Execute os fixtures após mudar prompt ou modelo e acompanhe spread de notas, deltas médios e trocas de ranking.',
    'app.privacy':
      'Armazenamento da chave: {storage}. O conteúdo do CV é enviado diretamente para {provider} somente após clicar em Processar. {redaction}',
    'provider.setup.badge': 'Configuração de IA no navegador',
    'provider.setup.title': 'Curriculum Tools',
    'provider.setup.subtitle':
      'Conecte OpenAI, Gemini, Claude, Amazon Bedrock, DeepSeek ou um endpoint local compatível com OpenAI antes de revisar ou classificar CVs.',
    'provider.setup.privacy':
      'As chaves de API ficam apenas em memória por padrão e não são salvas no navegador sem sua escolha explícita. O texto do CV é enviado diretamente ao provedor selecionado apenas ao clicar em Processar.',
    'provider.setup.provider': 'Provedor',
    'provider.setup.region': 'Região AWS',
    'provider.setup.baseUrl': 'URL base do endpoint',
    'provider.setup.baseUrlOptional': 'URL de proxy CORS / gateway (opcional)',
    'provider.setup.key': 'Chave de API',
    'provider.setup.keyOptional': 'Chave de API (opcional)',
    'provider.setup.model': 'Modelo',
    'provider.setup.placeholder': 'Cole sua chave do provedor',
    'provider.setup.placeholderOptional':
      'Opcional: cole uma chave se o endpoint exigir autenticação',
    'provider.setup.validation':
      'Informe uma chave de API e um modelo antes de testar.',
    'provider.setup.validationModel': 'Informe um modelo antes de testar.',
    'provider.setup.validationUrl':
      'Informe uma URL http:// ou https:// válida.',
    'provider.setup.fetchModels': 'Buscar modelos',
    'provider.setup.fetchingModels': 'Buscando modelos...',
    'provider.setup.modelsUnsupported':
      'A listagem de modelos não está disponível para este provedor.',
    'provider.setup.modelsEmpty':
      'Nenhum modelo foi retornado por este endpoint do provedor.',
    'provider.setup.modelsFetched': '{count} modelos carregados.',
    'provider.setup.storageMode.label': 'Armazenamento da chave de API',
    'provider.setup.storageMode.memory':
      'Somente em memória (recomendado, limpo ao recarregar)',
    'provider.setup.storageMode.session': 'Somente nesta aba (sessionStorage)',
    'provider.setup.storageMode.local':
      'Lembrar neste navegador (localStorage)',
    'provider.setup.tryDemo': 'Testar Modo Demo',
    'provider.setup.tryDemoHint':
      'Explore revisões e rankings de exemplo sem chave de API.',
    'provider.setup.risk.title': 'Aviso de conexão:',
    'provider.setup.risk.claude':
      'Chamadas diretas à Anthropic enviam o cabeçalho anthropic-dangerous-direct-browser-access. Use uma chave pessoal em um dispositivo confiável e prefira armazenamento apenas em memória.',
    'provider.setup.risk.bedrock':
      'Amazon Bedrock usa chaves Bearer Token na API Converse. Como os endpoints nativos da AWS não habilitam CORS para navegadores, informe uma URL de API Gateway ou proxy.',
    'provider.setup.risk.openaiCompatible':
      'Funciona com servidores locais (Ollama, LM Studio, vLLM) ou OpenRouter. Certifique-se de que o servidor permita CORS desta origem.',
    'provider.setup.testing': 'Testando provedor',
    'provider.setup.submit': 'Testar e Salvar',
    'provider.setup.feature.browser': 'Direto no navegador',
    'provider.setup.feature.browserValue': 'Sem backend obrigatório',
    'provider.setup.feature.storage': 'Memória por padrão',
    'provider.setup.feature.storageValue': 'Persistência opcional',
    'provider.setup.feature.direct': 'Chamadas diretas',
    'provider.setup.feature.directValue': 'Disparadas em Processar',
    'provider.setup.redaction.label':
      'Redigir dados sensíveis antes das chamadas de API',
    'provider.setup.redaction.help':
      'Remove rótulos de nome completo, email, documentos, rótulos de endereço, telefones e URLs dos prompts antes do envio.',
    'provider.status.connected': '{provider} conectado',
    'provider.status.saved': 'Provedor testado e salvo.',
    'provider.status.testing': 'Testando',
    'provider.status.retest': 'Retestar',
    'provider.status.edit': 'Editar',
    'provider.status.clear': 'Limpar',
    'provider.status.clearAllData': 'Limpar todos os dados locais',
    'provider.status.allDataCleared':
      'Todas as chaves, rascunhos de CV, decisões de RH e execuções salvas localmente foram removidas.',
    'provider.status.cleared': 'Configuração do provedor removida.',
    'provider.status.failed': 'Falha ao retestar o provedor.',
    'provider.status.noKey': 'Sem chave de API',
    'provider.status.storage.memory': 'Somente memória',
    'provider.status.storage.session': 'Armazenamento da sessão',
    'provider.status.storage.local': 'Armazenamento local',
    'provider.status.demoActive': 'Modo demo ativo',
    'provider.status.demoDescription':
      'Usando revisões e rankings de exemplo offline. Conecte um provedor para analisar seus próprios CVs.',
    'provider.status.connectReal': 'Conectar provedor',
    'provider.status.redactionOn': 'Redação de dados sensíveis: ativada',
    'provider.status.redactionOff': 'Redação de dados sensíveis: desativada',
    'provider.redaction.enabled': 'A redação de dados sensíveis está ativada.',
    'provider.redaction.disabled':
      'A redação de dados sensíveis está desativada; prompts são enviados sem alterações.',
    'app.undoClear.message':
      'A configuração do provedor foi removida. Você pode desfazer essa ação por alguns segundos.',
    'app.undoClear.action': 'Desfazer limpeza',
    'candidate.eyebrow': 'Candidato',
    'candidate.title': 'Revisor de CV',
    'candidate.description':
      'Revise um CV para uma vaga-alvo e receba forças, lacunas e sugestões de reescrita.',
    'candidate.loadSample': 'Carregar exemplo',
    'candidate.jobTitle': 'Título da vaga',
    'candidate.jobDescription': 'Descrição da vaga',
    'candidate.upload': 'Enviar CV',
    'candidate.uploadHint':
      'Arquivos suportados: .txt, .pdf e .docx (até 10 MB).',
    'candidate.dropzoneHint':
      'Arraste e solte um arquivo aqui ou cole o texto do CV abaixo.',
    'candidate.draft.persist':
      'Lembrar rascunho do CV neste navegador (opcional)',
    'candidate.draft.clear': 'Limpar texto do CV',
    'candidate.cvText': 'Texto do CV',
    'candidate.extracting': 'Extraindo {filename}',
    'candidate.ready': '{filename} pronto',
    'candidate.extractError': 'Não foi possível extrair o texto do arquivo.',
    'hr.extractError': 'Não foi possível extrair o texto do arquivo.',
    'candidate.validation':
      'Informe título, descrição da vaga e texto do CV antes de processar.',
    'candidate.processError': 'Não foi possível processar este CV.',
    'candidate.processing': 'Processando',
    'candidate.process': 'Processar',
    'candidate.processHint':
      'O conteúdo só é enviado quando você clica em Processar. Revise a qualidade antes de usar externamente.',
    'candidate.resultTitle': 'Resultado da Revisão',
    'candidate.resultEmpty':
      'Execute a revisão para ver nota, lacunas e recomendações.',
    'result.score': 'Nota',
    'result.noItems': 'Nenhum item retornado.',
    'result.loading': 'Processando resultado',
    'result.ready': 'Análise concluída',
    'export.json': 'Exportar JSON',
    'export.csv': 'Exportar CSV',
    'export.text': 'Exportar texto',
    'export.markdown': 'Exportar Markdown',
    'export.print': 'Imprimir / Salvar PDF',
    'candidate.includeToolkit':
      'Gerar Toolkit de Carreira (CV reescrito, carta de apresentação, perguntas de entrevista)',
    'candidate.previewPrompt': 'Pré-visualizar prompt',
    'candidate.estimatedCost': 'Custo estimado: {cost}.',
    'candidate.toolkit.onDemandTitle': 'Toolkit de Carreira ainda não gerado',
    'candidate.toolkit.onDemandHint':
      'Gere sob demanda um CV reescrito, carta de apresentação e simulado de entrevista para a vaga atual.',
    'candidate.toolkit.generate': 'Gerar Toolkit de Carreira',
    'candidate.history.title': 'Revisões recentes (local)',
    'candidate.history.restore': 'Carregar',
    'hr.candidate.showDetails': 'Detalhes',
    'hr.candidate.hideDetails': 'Ocultar detalhes',
    'hr.blindMode.label': 'Modo triagem às cegas (reduz viés)',
    'hr.blindMode.help':
      'Anonimiza nomes, anos de formação e dados demográficos antes da avaliação por IA e oculta identidades até você revelar.',
    'hr.blindMode.badge': 'Triagem às cegas',
    'hr.blindMode.reveal': 'Revelar identidades',
    'hr.blindMode.hide': 'Ocultar identidades',
    'candidate.summaryChart': 'Métricas de Aderência',
    'candidate.metric.overall': 'Nota geral',
    'candidate.metric.strengths': 'Sinais de força',
    'candidate.metric.gaps': 'Sinais de lacuna',
    'candidate.metric.recommendations': 'Acionabilidade',
    'candidate.metric.evidenceCoverage': 'Cobertura de evidências',
    'candidate.metric.interviewReadiness': 'Preparo para entrevista',
    'candidate.list.strengths': 'Forças',
    'candidate.list.concerns': 'Riscos',
    'candidate.list.gaps': 'Lacunas',
    'candidate.list.recommendations': 'Recomendações',
    'candidate.list.rewritten': 'Bullets reescritos',
    'candidate.list.rewrittenCv': 'CV reescrito',
    'candidate.list.coverLetter': 'Carta de apresentação',
    'candidate.list.interviewQa':
      'Perguntas de entrevista e respostas sugeridas',
    'candidate.interview.suggestedAnswer': 'Resposta sugerida',
    'hr.eyebrow': 'RH',
    'hr.title': 'Ranking de CVs',
    'hr.description':
      'Classifique vários CVs para uma vaga, revise evidências e riscos e mantenha notas de decisão por candidato.',
    'hr.loadSample': 'Carregar lote de exemplo',
    'hr.upload': 'Arquivos de CV',
    'hr.uploadHint':
      'Envie vários CVs (.txt, .pdf, .docx até 10 MB cada) para montar uma shortlist.',
    'hr.dropzoneHint':
      'Arraste e solte arquivos aqui. Arquivos inválidos são ignorados e os válidos continuam.',
    'hr.extracting': 'Extraindo arquivos...',
    'hr.ready': 'pronto',
    'hr.validation': 'Informe título, descrição e ao menos um CV válido.',
    'hr.processError': 'Não foi possível classificar os CVs.',
    'hr.processing': 'Processando...',
    'hr.batchProcessing': 'Processando candidato {index} de {total}...',
    'hr.process': 'Processar',
    'hr.processHint':
      'Cada candidato é avaliado separadamente com concorrência limitada para melhorar consistência e resiliência.',
    'hr.resultTitle': 'Resultado do Ranking',
    'hr.rankList': 'Candidatos Classificados',
    'hr.resultEmpty': 'Envie CVs e processe para ver a lista classificada.',
    'hr.recommendation': 'Recomendação',
    'hr.recommendationDistribution': 'Distribuição de recomendações',
    'hr.recommendation.strong_yes': 'Sim forte',
    'hr.recommendation.yes': 'Sim',
    'hr.recommendation.maybe': 'Talvez',
    'hr.recommendation.no': 'Não',
    'hr.dashboard.title': 'Métricas de Ranking',
    'hr.dashboard.count': 'Candidatos classificados',
    'hr.dashboard.average': 'Nota média',
    'hr.dashboard.max': 'Maior nota',
    'hr.dashboard.min': 'Menor nota',
    'hr.dashboard.topCandidate': 'Melhor candidato',
    'hr.dashboard.median': 'Nota mediana',
    'hr.dashboard.deviation': 'Desvio de notas',
    'hr.dashboard.yesRate': 'Sim ou melhor',
    'hr.dashboard.comparison': 'Média vs melhor candidato',
    'hr.dashboard.comparisonHint':
      'O melhor candidato define a referência (10.0), enquanto a média reflete a qualidade geral do grupo.',
    'hr.dashboard.spread': 'Diferença de notas',
    'hr.list.interviewQuestions': 'Perguntas de entrevista',
    'hr.matrix.eyebrow': 'Matriz de Triagem',
    'hr.matrix.action': 'Comparar',
    'hr.matrix.title': 'Comparação Lado a Lado de Candidatos',
    'hr.matrix.overlaps': 'Sobreposições de Notas',
    'hr.matrix.metrics': 'Métricas de Avaliação',
    'hr.matrix.fitScore': 'Nota Geral de Aderência',
    'hr.matrix.confidence': 'Nível de Confiança',
    'hr.matrix.readiness': 'Prontidão para Entrevista',
    'hr.matrix.readinessValue': '{count} perguntas',
    'hr.matrix.unsupportedTitle': 'Alegações Sem Suporte',
    'hr.matrix.unsupportedDescription':
      'O CV carece de evidência semântica direta para {count} afirmações.',
    'scorecard.title': 'Scorecard',
    'scorecard.subtitle': 'Avaliação Multidimensional',
    'scorecard.fit': 'Aderência',
    'scorecard.fitDescription':
      'Combinação ponderada de nota, evidência e sobreposição de palavras-chave.',
    'scorecard.completeness': 'Completude',
    'scorecard.completenessDescription':
      'Quantas seções de saída a IA preencheu.',
    'scorecard.risk': 'Segurança',
    'scorecard.riskDescription':
      'Risco invertido: menos lacunas e alegações sem suporte = maior.',
    'scorecard.interviewReadiness': 'Entrevista',
    'scorecard.interviewReadinessDescription':
      'Q&A, carta, CV reescrito e cobertura de bullets.',
    'skillGap.title': 'Análise de habilidades',
    'skillGap.subtitle': 'Análise de Lacunas de Palavras-chave',
    'skillGap.matchRate': 'Taxa de correspondência',
    'skillGap.matched': 'Encontradas',
    'skillGap.missing': 'Ausentes',
    'skillGap.bonus': 'Habilidades bônus',
    'skillGap.categoryBreakdown': 'Divisão por categoria',
    'skillGap.technical': 'Técnico',
    'skillGap.soft': 'Habilidades interpessoais',
    'hr.pipeline.title': 'Analítica de Pipeline',
    'hr.pipeline.scoreDistribution': 'Distribuição de Notas',
    'hr.pipeline.interviewFunnel': 'Funil de Entrevista',
    'hr.pipeline.shortlistEfficiency': 'Eficiência da shortlist',
    'hr.pipeline.strengthDiversity': 'Diversidade de forças',
    'hr.pipeline.topConcerns': 'Principais riscos',
    'hr.pipeline.candidates': 'candidatos',
    'hr.pipeline.cumulative': 'cumulativo',
    'quality.title': 'Qualidade',
    'quality.subtitle': 'Harness de Avaliação',
    'quality.description':
      'Valide qualidade de prompt e estabilidade de ranking usando fixtures fixos. Isso ajuda a detectar desvio de notas e volatilidade de ranking após mudanças de prompt ou modelo.',
    'quality.demoRequiresProvider':
      'Conecte um provedor de IA ativo para executar o Harness de Avaliação de Qualidade.',
    'quality.howToUse': 'Como usar esta ferramenta',
    'quality.step1': '1) Execute fixtures após mudar prompts/modelos.',
    'quality.step2': '2) Revise deltas médios e trocas de ranking.',
    'quality.step3':
      '3) Investigue avisos antes de confiar nos resultados em fluxos de contratação.',
    'quality.runFixtures': 'Executar fixtures',
    'quality.runningFixtures': 'Executando fixtures',
    'quality.runsStored': 'Execuções salvas',
    'quality.candidateAvgDelta': 'Delta médio candidato',
    'quality.hrRankSwaps': 'Trocas de ranking RH',
    'quality.promptQualityDeltas': 'Deltas de qualidade de prompt',
    'quality.candidateAvg': 'Média candidato',
    'quality.hrAvg': 'Média RH',
    'quality.scoreDriftMonitor': 'Monitor de desvio de notas',
    'quality.lastRun': 'Última execução',
    'quality.warning': 'aviso',
    'quality.fixtureHistory': 'Histórico de notas por fixture',
    'quality.timing': 'Duração',
    'candidate.tab.overview': 'Visão Geral',
    'candidate.tab.toolkit': 'Toolkit de Carreira',
    'candidate.rerunDiff': 'Diferença da reexecução',
    'candidate.scoreDelta': 'Delta da nota',
    'candidate.strengthItems': 'Itens de força',
    'candidate.gapItems': 'Itens de lacuna',
    'candidate.quality.reliabilityChecks': 'Controles de confiabilidade',
    'candidate.quality.unsupportedGuard': 'Filtro de afirmações sem suporte',
    'candidate.quality.allVerified':
      'Todas as alegações verificadas com dados do CV.',
    'candidate.quality.unsupportedClaims':
      'Falta de evidência semântica para {count} afirmações.',
    'quality.table.fixture': 'Fixture',
    'quality.table.latestScore': 'Última Nota',
    'quality.table.avgScore': 'Nota Média',
    'quality.table.drift': 'Desvio',
    'quality.table.history': 'Histórico',
    'quality.table.latestAvg': 'Última Média',
    'quality.table.overallAvg': 'Média Geral',
    'quality.details.promptVersions': 'Versões de prompt',
    'quality.details.evidenceCoverage': 'Cobertura de evidências',
    'quality.details.rankOrder': 'Última ordem de ranking',
    'candidate.interview.noQuestions':
      'Nenhuma pergunta de entrevista encontrada',
    'candidate.interview.eyebrow': 'Prática interativa',
    'candidate.interview.title': 'Simulador de Entrevista (P&R)',
    'candidate.interview.questionPrefix': 'P',
    'candidate.interview.noneMatching': 'Nenhuma correspondência',
    'candidate.interview.fullyMatched': 'Totalmente correspondente!',
    'candidate.interview.yourResponse': 'Sua resposta',
    'candidate.interview.placeholder':
      'Digite sua resposta aqui para comparar com a abordagem sugerida...',
    'candidate.interview.checkApproach': 'Verificar abordagem',
    'candidate.interview.reset': 'Reiniciar',
    'candidate.interview.suggestedStrategy': 'Estratégia Sugerida',
    'candidate.interview.contentMatch': 'Correspondência de Conteúdo: {score}%',
    'candidate.playground.eyebrow': 'Playground',
    'candidate.playground.title': 'Aprimorador de Bullets do CV',
    'candidate.playground.reset': 'Reiniciar bullet',
    'candidate.playground.step1': '1. Selecione uma força da revisão',
    'candidate.playground.step2': '2. Refinar e polir',
    'candidate.playground.suggestions': 'Sugestões da IA',
    'candidate.playground.copyHint':
      'Copie isso para o seu currículo para quantificar o impacto.',
  },
  'fr-CA': {
    'language.label': 'Langue',
    'language.option.en': 'Anglais (US)',
    'language.option.pt': 'Portugais (Brésil)',
    'language.option.es': 'Espagnol (Mexique)',
    'language.option.fr': 'Français (Canada)',
    'app.kicker': 'Outils de CV',
    'app.badge': 'Workflow dans le navigateur',
    'app.navLabel': 'Outils principaux',
    'app.title': 'Outils IA pour candidats et RH',
    'app.subtitle':
      'Analysez un CV pour un poste ou classez plusieurs CV pour une description de poste. Le contenu est envoyé uniquement après avoir cliqué sur Traiter.',
    'candidate.title': 'Lecteur de CV',
    'candidate.process': 'Traiter',
    'hr.title': 'Classement des CV',
    'hr.process': 'Traiter',
  },
  'es-MX': {
    'common.cancel': 'Cancelar',
    'language.label': 'Idioma',
    'language.option.en': 'Inglés (EE. UU.)',
    'language.option.pt': 'Portugués (Brasil)',
    'language.option.es': 'Español (México)',
    'language.option.fr': 'Francés (Canadá)',
    'app.kicker': 'Curriculum Tools',
    'app.badge': 'Flujo directo en el navegador',
    'app.navLabel': 'Herramientas principales',
    'app.title': 'Herramientas de IA para candidatos y RRHH',
    'app.subtitle':
      'Revisa un CV para un puesto o clasifica varios CVs para una descripción de trabajo. El contenido solo se envía cuando haces clic en Procesar.',
    'app.tab.candidate': 'Candidato',
    'app.tab.hr': 'RRHH',
    'app.tab.quality': 'Calidad',
    'app.toolIntro.title': 'Guía de herramienta',
    'app.toolIntro.toggle': 'Ver pasos',
    'app.toolIntro.candidateTitle': 'Revisor de CV para Candidato',
    'app.toolIntro.candidateDescription':
      'Analiza un CV para un puesto y recibe mejoras prácticas, contenido reescrito y orientación de entrevista.',
    'app.toolIntro.candidateSteps':
      'Paso 1: agrega contexto del puesto. Paso 2: sube o pega el texto del CV. Paso 3: procesa y revisa puntuación, brechas y toolkit.',
    'app.toolIntro.hrTitle': 'Ranking de CVs para RRHH',
    'app.toolIntro.hrDescription':
      'Evalúa varios CVs para un puesto, compara candidatos ordenados y guarda decisiones con notas y etiquetas.',
    'app.toolIntro.hrSteps':
      'Paso 1: agrega contexto del puesto. Paso 2: sube varios CVs. Paso 3: procesa ranking, compara candidatos y exporta resultados.',
    'app.toolIntro.qualityTitle': 'Harness de Evaluación de Calidad',
    'app.toolIntro.qualityDescription':
      'Ejecuta paquetes de fixtures para seguir calidad de prompts, deriva de puntuaciones y estabilidad de ranking.',
    'app.toolIntro.qualitySteps':
      'Ejecuta fixtures tras cambios de prompt o modelo y monitorea spread, deltas promedio y cambios de ranking.',
    'app.privacy':
      'Almacenamiento de clave: {storage}. El contenido del CV se envía directamente a {provider} solo después de hacer clic en Procesar. {redaction}',
    'provider.setup.badge': 'Configuración IA en navegador',
    'provider.setup.title': 'Curriculum Tools',
    'provider.setup.subtitle':
      'Conecta OpenAI, Gemini, Claude, Amazon Bedrock, DeepSeek o un endpoint local compatible con OpenAI antes de revisar o clasificar CVs.',
    'provider.setup.privacy':
      'Las claves API permanecen solo en memoria por defecto y no se guardan en el navegador salvo que lo elijas explícitamente. El texto del CV se envía al proveedor solo al hacer clic en Procesar.',
    'provider.setup.provider': 'Proveedor',
    'provider.setup.region': 'Región AWS',
    'provider.setup.baseUrl': 'URL base del endpoint',
    'provider.setup.baseUrlOptional': 'URL de proxy CORS / gateway (opcional)',
    'provider.setup.key': 'Clave API',
    'provider.setup.keyOptional': 'Clave API (opcional)',
    'provider.setup.model': 'Modelo',
    'provider.setup.placeholder': 'Pega tu clave del proveedor',
    'provider.setup.placeholderOptional':
      'Opcional: pega una clave si el endpoint requiere autenticación',
    'provider.setup.validation':
      'Introduce una clave API y un modelo antes de probar.',
    'provider.setup.validationModel': 'Introduce un modelo antes de probar.',
    'provider.setup.validationUrl':
      'Introduce una URL http:// o https:// válida.',
    'provider.setup.fetchModels': 'Obtener modelos',
    'provider.setup.fetchingModels': 'Obteniendo modelos...',
    'provider.setup.modelsUnsupported':
      'La lista de modelos no está disponible para este proveedor.',
    'provider.setup.modelsEmpty':
      'Este endpoint del proveedor no devolvió modelos.',
    'provider.setup.modelsFetched': '{count} modelos cargados.',
    'provider.setup.storageMode.label': 'Almacenamiento de clave API',
    'provider.setup.storageMode.memory':
      'Solo en memoria (recomendado, se borra al recargar)',
    'provider.setup.storageMode.session':
      'Solo en esta pestaña (sessionStorage)',
    'provider.setup.storageMode.local':
      'Recordar en este navegador (localStorage)',
    'provider.setup.tryDemo': 'Probar Modo Demo',
    'provider.setup.tryDemoHint':
      'Explora revisiones y rankings de ejemplo sin clave API.',
    'provider.setup.risk.title': 'Aviso de conexión:',
    'provider.setup.risk.claude':
      'Las llamadas directas a Anthropic envían el encabezado anthropic-dangerous-direct-browser-access. Usa una clave personal en un dispositivo confiable y prefiere almacenamiento solo en memoria.',
    'provider.setup.risk.bedrock':
      'Amazon Bedrock usa claves Bearer Token en la API Converse. Como los endpoints nativos de AWS no habilitan CORS para navegadores, indica una URL de API Gateway o proxy.',
    'provider.setup.risk.openaiCompatible':
      'Funciona con servidores locales (Ollama, LM Studio, vLLM) u OpenRouter. Asegúrate de que el servidor permita CORS desde este origen.',
    'provider.setup.testing': 'Probando proveedor',
    'provider.setup.submit': 'Probar y Guardar',
    'provider.setup.feature.browser': 'Primero en el navegador',
    'provider.setup.feature.browserValue': 'Sin backend obligatorio',
    'provider.setup.feature.storage': 'Memoria por defecto',
    'provider.setup.feature.storageValue': 'Persistencia opcional',
    'provider.setup.feature.direct': 'Llamadas directas',
    'provider.setup.feature.directValue': 'Se activan al procesar',
    'provider.setup.redaction.label':
      'Redactar datos sensibles antes de las llamadas API',
    'provider.setup.redaction.help':
      'Elimina etiquetas de nombre completo, correo, documentos, etiquetas de dirección, teléfonos y URLs de los prompts antes de enviarlos.',
    'provider.status.connected': '{provider} conectado',
    'provider.status.saved': 'Proveedor probado y guardado.',
    'provider.status.testing': 'Probando',
    'provider.status.retest': 'Reprobar',
    'provider.status.edit': 'Editar',
    'provider.status.clear': 'Limpiar',
    'provider.status.clearAllData': 'Borrar todos los datos locales',
    'provider.status.allDataCleared':
      'Se eliminaron todas las claves, borradores de CV, decisiones de RRHH y ejecuciones guardadas localmente.',
    'provider.status.cleared': 'Configuración del proveedor eliminada.',
    'provider.status.failed': 'Fallo al reprobar el proveedor.',
    'provider.status.noKey': 'Sin clave API',
    'provider.status.storage.memory': 'Solo memoria',
    'provider.status.storage.session': 'Almacenamiento de sesión',
    'provider.status.storage.local': 'Almacenamiento local',
    'provider.status.demoActive': 'Modo demo activo',
    'provider.status.demoDescription':
      'Usando revisiones y rankings de ejemplo sin conexión. Conecta un proveedor para analizar tus propios CVs.',
    'provider.status.connectReal': 'Conectar proveedor',
    'provider.status.redactionOn': 'Redacción de datos sensibles: activada',
    'provider.status.redactionOff': 'Redacción de datos sensibles: desactivada',
    'provider.redaction.enabled':
      'La redacción de datos sensibles está activada.',
    'provider.redaction.disabled':
      'La redacción de datos sensibles está desactivada; los prompts se envían sin cambios.',
    'app.undoClear.message':
      'La configuración del proveedor se eliminó. Puedes deshacer esta acción por unos segundos.',
    'app.undoClear.action': 'Deshacer limpieza',
    'candidate.eyebrow': 'Candidato',
    'candidate.title': 'Revisor de CV',
    'candidate.description':
      'Revisa un CV contra un puesto objetivo y recibe fortalezas, brechas y sugerencias de reescritura.',
    'candidate.loadSample': 'Cargar ejemplo',
    'candidate.jobTitle': 'Título del puesto',
    'candidate.jobDescription': 'Descripción del puesto',
    'candidate.upload': 'Subir CV',
    'candidate.uploadHint':
      'Archivos compatibles: .txt, .pdf y .docx (hasta 10 MB).',
    'candidate.dropzoneHint':
      'Arrastra y suelta un archivo aquí o pega el texto del CV abajo.',
    'candidate.draft.persist':
      'Recordar borrador de CV en este navegador (opcional)',
    'candidate.draft.clear': 'Borrar texto del CV',
    'candidate.cvText': 'Texto del CV',
    'candidate.extracting': 'Extrayendo {filename}',
    'candidate.ready': '{filename} listo',
    'candidate.extractError': 'No se pudo extraer el texto de este archivo.',
    'hr.extractError': 'No se pudo extraer el texto de este archivo.',
    'candidate.validation':
      'Agrega título, descripción del puesto y texto del CV antes de procesar.',
    'candidate.processError': 'No se pudo procesar este CV.',
    'candidate.processing': 'Procesando',
    'candidate.process': 'Procesar',
    'candidate.processHint':
      'El contenido solo se envía cuando haces clic en Procesar. Revisa la calidad antes de usarlo externamente.',
    'candidate.resultTitle': 'Resultado de Revisión',
    'candidate.resultEmpty':
      'Ejecuta la revisión para ver puntuación, brechas y recomendaciones.',
    'result.score': 'Puntuación',
    'result.noItems': 'No se devolvieron elementos.',
    'result.loading': 'Procesando resultado',
    'result.ready': 'Análisis completado',
    'export.json': 'Exportar JSON',
    'export.csv': 'Exportar CSV',
    'export.text': 'Exportar texto',
    'export.markdown': 'Exportar Markdown',
    'export.print': 'Imprimir / Guardar PDF',
    'candidate.includeToolkit':
      'Generar Toolkit de Carrera (CV reescrito, carta de presentación, P&R de entrevista)',
    'candidate.previewPrompt': 'Previsualizar prompt',
    'candidate.estimatedCost': 'Costo estimado: {cost}.',
    'candidate.toolkit.onDemandTitle': 'Toolkit de Carrera aún no generado',
    'candidate.toolkit.onDemandHint':
      'Genera bajo demanda un CV reescrito, carta de presentación y preguntas de entrevista para el puesto actual.',
    'candidate.toolkit.generate': 'Generar Toolkit de Carrera',
    'candidate.history.title': 'Revisiones recientes (local)',
    'candidate.history.restore': 'Cargar',
    'hr.candidate.showDetails': 'Detalles',
    'hr.candidate.hideDetails': 'Ocultar detalles',
    'hr.blindMode.label': 'Modo selección ciega (reduce sesgos)',
    'hr.blindMode.help':
      'Anonimiza nombres, años de graduación y datos demográficos antes de la evaluación IA y oculta identidades hasta revelarlas.',
    'hr.blindMode.badge': 'Modo ciego',
    'hr.blindMode.reveal': 'Revelar identidades',
    'hr.blindMode.hide': 'Ocultar identidades',
    'candidate.summaryChart': 'Métricas de Ajuste',
    'candidate.metric.overall': 'Puntuación general',
    'candidate.metric.strengths': 'Señales de fortaleza',
    'candidate.metric.gaps': 'Señales de brecha',
    'candidate.metric.recommendations': 'Accionabilidad',
    'candidate.metric.evidenceCoverage': 'Cobertura de evidencia',
    'candidate.metric.interviewReadiness': 'Preparación para entrevista',
    'candidate.list.strengths': 'Fortalezas',
    'candidate.list.concerns': 'Riesgos',
    'candidate.list.gaps': 'Brechas',
    'candidate.list.recommendations': 'Recomendaciones',
    'candidate.list.rewritten': 'Bullets reescritos',
    'candidate.list.rewrittenCv': 'CV reescrito',
    'candidate.list.coverLetter': 'Carta de presentación',
    'candidate.list.interviewQa':
      'Preguntas de entrevista y respuestas sugeridas',
    'candidate.interview.suggestedAnswer': 'Respuesta sugerida',
    'hr.eyebrow': 'RRHH',
    'hr.title': 'Ranking de CVs',
    'hr.description':
      'Clasifica varios CVs para un puesto, revisa evidencias y riesgos y guarda notas de decisión por candidato.',
    'hr.loadSample': 'Cargar lote de ejemplo',
    'hr.upload': 'Archivos CV',
    'hr.uploadHint':
      'Sube varios CVs (.txt, .pdf, .docx hasta 10 MB cada uno) para crear una shortlist.',
    'hr.dropzoneHint':
      'Arrastra y suelta archivos aquí. Los archivos inválidos se omiten y los válidos siguen.',
    'hr.extracting': 'Extrayendo archivos...',
    'hr.ready': 'listo',
    'hr.validation': 'Agrega título, descripción y al menos un CV válido.',
    'hr.processError': 'No se pudieron clasificar los CVs.',
    'hr.processing': 'Procesando...',
    'hr.batchProcessing': 'Procesando candidato {index} de {total}...',
    'hr.process': 'Procesar',
    'hr.processHint':
      'Cada candidato se evalúa por separado con concurrencia controlada para mejorar consistencia y resiliencia.',
    'hr.resultTitle': 'Resultado de Ranking',
    'hr.rankList': 'Candidatos Clasificados',
    'hr.resultEmpty': 'Sube CVs y procesa para ver la lista ordenada.',
    'hr.recommendation': 'Recomendación',
    'hr.recommendationDistribution': 'Distribución de recomendaciones',
    'hr.recommendation.strong_yes': 'Sí fuerte',
    'hr.recommendation.yes': 'Sí',
    'hr.recommendation.maybe': 'Tal vez',
    'hr.recommendation.no': 'No',
    'hr.dashboard.title': 'Métricas de Ranking',
    'hr.dashboard.count': 'Candidatos clasificados',
    'hr.dashboard.average': 'Puntuación promedio',
    'hr.dashboard.max': 'Puntuación máxima',
    'hr.dashboard.min': 'Puntuación mínima',
    'hr.dashboard.topCandidate': 'Mejor candidato',
    'hr.dashboard.median': 'Puntuación mediana',
    'hr.dashboard.deviation': 'Desviación de puntuación',
    'hr.dashboard.yesRate': 'Sí o mejor',
    'hr.dashboard.comparison': 'Promedio vs mejor candidato',
    'hr.dashboard.comparisonHint':
      'El mejor candidato establece la referencia (10.0) mientras que el promedio refleja la calidad general del grupo.',
    'hr.dashboard.spread': 'Diferencia de puntuación',
    'hr.list.interviewQuestions': 'Preguntas de entrevista',
    'hr.matrix.eyebrow': 'Matriz de Triaje',
    'hr.matrix.action': 'Comparar',
    'hr.matrix.title': 'Comparativa Lado a Lado de Candidatos',
    'hr.matrix.overlaps': 'Solapamiento de Puntuaciones',
    'hr.matrix.metrics': 'Métricas de Evaluación',
    'hr.matrix.fitScore': 'Puntuación de Ajuste General',
    'hr.matrix.confidence': 'Nivel de Confianza',
    'hr.matrix.readiness': 'Preparación para Entrevista',
    'hr.matrix.readinessValue': '{count} preguntas',
    'hr.matrix.unsupportedTitle': 'Afirmaciones sin Soporte',
    'hr.matrix.unsupportedDescription':
      'El CV carece de evidencia semántica directa para {count} afirmaciones.',
    'scorecard.title': 'Scorecard',
    'scorecard.subtitle': 'Evaluación Multidimensional',
    'scorecard.fit': 'Ajuste',
    'scorecard.fitDescription':
      'Combinación ponderada de puntuación, evidencia y coincidencia de palabras clave.',
    'scorecard.completeness': 'Completitud',
    'scorecard.completenessDescription':
      'Cuántas secciones de salida completó la IA.',
    'scorecard.risk': 'Seguridad',
    'scorecard.riskDescription':
      'Riesgo invertido: menos brechas y afirmaciones sin soporte = más alto.',
    'scorecard.interviewReadiness': 'Entrevista',
    'scorecard.interviewReadinessDescription':
      'P&R, carta, CV reescrito y cobertura de bullets.',
    'skillGap.title': 'Análisis de habilidades',
    'skillGap.subtitle': 'Análisis de Brechas de Palabras Clave',
    'skillGap.matchRate': 'Tasa de coincidencia',
    'skillGap.matched': 'Encontradas',
    'skillGap.missing': 'Ausentes',
    'skillGap.bonus': 'Habilidades bonus',
    'skillGap.categoryBreakdown': 'Desglose por categoría',
    'skillGap.technical': 'Técnico',
    'skillGap.soft': 'Habilidades blandas',
    'hr.pipeline.title': 'Analítica de Pipeline',
    'hr.pipeline.scoreDistribution': 'Distribución de Puntuaciones',
    'hr.pipeline.interviewFunnel': 'Embudo de Entrevista',
    'hr.pipeline.shortlistEfficiency': 'Eficiencia de shortlist',
    'hr.pipeline.strengthDiversity': 'Diversidad de fortalezas',
    'hr.pipeline.topConcerns': 'Principales riesgos',
    'hr.pipeline.candidates': 'candidatos',
    'hr.pipeline.cumulative': 'acumulado',
    'quality.title': 'Calidad',
    'quality.subtitle': 'Harness de Evaluación',
    'quality.description':
      'Valida calidad de prompts y estabilidad de ranking usando fixtures fijos. Ayuda a detectar deriva de puntuaciones y volatilidad de ranking tras cambios de prompt o modelo.',
    'quality.demoRequiresProvider':
      'Conecta un proveedor de IA activo para ejecutar el Harness de Evaluación de Calidad.',
    'quality.howToUse': 'Cómo usar esta herramienta',
    'quality.step1': '1) Ejecuta fixtures tras cambiar prompts/modelos.',
    'quality.step2': '2) Revisa deltas promedio y cambios de ranking.',
    'quality.step3':
      '3) Investiga advertencias antes de confiar en resultados en flujos de contratación.',
    'quality.runFixtures': 'Ejecutar fixtures',
    'quality.runningFixtures': 'Ejecutando fixtures',
    'quality.runsStored': 'Ejecuciones guardadas',
    'quality.candidateAvgDelta': 'Delta promedio candidato',
    'quality.hrRankSwaps': 'Cambios de ranking RRHH',
    'quality.promptQualityDeltas': 'Deltas de calidad de prompt',
    'quality.candidateAvg': 'Promedio candidato',
    'quality.hrAvg': 'Promedio RRHH',
    'quality.scoreDriftMonitor': 'Monitor de deriva de puntuaciones',
    'quality.lastRun': 'Última ejecución',
    'quality.warning': 'advertencia',
    'quality.fixtureHistory': 'Histórico de puntuaciones por fixture',
    'quality.timing': 'Duración',
    'candidate.tab.overview': 'Vista General',
    'candidate.tab.toolkit': 'Toolkit de Carrera',
    'candidate.rerunDiff': 'Diferencia de reejecución',
    'candidate.scoreDelta': 'Delta de puntuación',
    'candidate.strengthItems': 'Elementos de fortaleza',
    'candidate.gapItems': 'Elementos de brecha',
    'candidate.quality.reliabilityChecks': 'Controles de confiabilidad',
    'candidate.quality.unsupportedGuard': 'Filtro de afirmaciones sin soporte',
    'candidate.quality.allVerified':
      'Todas las afirmaciones verificadas con datos del CV.',
    'candidate.quality.unsupportedClaims':
      'Falta de evidencia semántica para {count} afirmaciones.',
    'quality.table.fixture': 'Fixture',
    'quality.table.latestScore': 'Última Puntuación',
    'quality.table.avgScore': 'Puntuación Media',
    'quality.table.drift': 'Deriva',
    'quality.table.history': 'Historial',
    'quality.table.latestAvg': 'Último Promedio',
    'quality.table.overallAvg': 'Promedio General',
    'quality.details.promptVersions': 'Versiones de prompt',
    'quality.details.evidenceCoverage': 'Cobertura de evidencia',
    'quality.details.rankOrder': 'Último orden de ranking',
    'candidate.interview.noQuestions':
      'No se encontraron preguntas de entrevista',
    'candidate.interview.eyebrow': 'Práctica interactiva',
    'candidate.interview.title': 'Simulador de Entrevistas (P&R)',
    'candidate.interview.questionPrefix': 'P',
    'candidate.interview.noneMatching': 'Ninguna coincidencia',
    'candidate.interview.fullyMatched': '¡Coincidencia total!',
    'candidate.interview.yourResponse': 'Tu respuesta',
    'candidate.interview.placeholder':
      'Escribe tu respuesta aquí para comparar con el enfoque sugerido...',
    'candidate.interview.checkApproach': 'Verificar enfoque',
    'candidate.interview.reset': 'Reiniciar',
    'candidate.interview.suggestedStrategy': 'Estrategia Sugerida',
    'candidate.interview.contentMatch': 'Coincidencia de Contenido: {score}%',
    'candidate.playground.eyebrow': 'Playground',
    'candidate.playground.title': 'Mejorador de Bullets del CV',
    'candidate.playground.reset': 'Reiniciar bullet',
    'candidate.playground.step1': '1. Selecciona una fortaleza de la revisión',
    'candidate.playground.step2': '2. Refinar y pulir',
    'candidate.playground.suggestions': 'Sugerencias de IA',
    'candidate.playground.copyHint':
      'Copia esto en tu currículum para cuantificar el impacto.',
  },
};

type TranslationValues = Record<string, string | number>;

type I18nContextValue = {
  locale: Locale;
  setLocale(locale: Locale): void;
  t(key: string, values?: TranslationValues): string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const readLocale = (): Locale => {
  const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);

  if (
    saved === 'en-US' ||
    saved === 'pt-BR' ||
    saved === 'es-MX' ||
    saved === 'fr-CA'
  ) {
    return saved;
  }

  return DEFAULT_LOCALE;
};

const writeLocale = (locale: Locale) => {
  window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
};

const applyTemplate = (
  template: string,
  values?: TranslationValues,
): string => {
  if (!values) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!(key in values)) {
      return `{${key}}`;
    }

    return String(values[key]);
  });
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readLocale());

  const setLocale = (nextLocale: Locale) => {
    setLocaleState(nextLocale);
    writeLocale(nextLocale);
  };

  const value = useMemo<I18nContextValue>(() => {
    return {
      locale,
      setLocale,
      t(key, values) {
        const dictionary = dictionaries[locale];
        const fallback = dictionaries[DEFAULT_LOCALE][key] ?? key;
        return applyTemplate(dictionary[key] ?? fallback, values);
      },
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error('useI18n must be used inside I18nProvider.');
  }

  return context;
};
