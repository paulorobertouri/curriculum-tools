# AI Providers & Models

Curriculum Tools connects directly from the browser to six provider backends. Each adapter implements `AiProviderAdapter` (`testConnection`, `listModels`, `reviewCandidateCv`, `rankHrCvs`) and normalizes HTTP and network errors into typed `ProviderError` kinds (`auth`, `quota`, `network`, `provider`, `parse`, `validation`).

## Supported Providers & Model Catalog

| Provider                      | Default Model (Low-Cost)    | Curated Suggestions                                                                                                                                                                                                              | Endpoint                                                                                  | Structured JSON Mode                                                        |
| ----------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **OpenAI (GPT)**              | `gpt-6-luna`                | `gpt-6-luna`, `gpt-6.2-sol`, `gpt-6.3-astra`, `gpt-6.1-terra`, `gpt-5.4-mini`, `gpt-5.4`                                                                                                                                         | `POST https://api.openai.com/v1/responses`                                                | `text.format.type = "json_schema"` (strict schema)                          |
| **Google Gemini**             | `gemini-3.5-flash-lite`     | `gemini-3.5-flash-lite`, `gemini-flash-lite-latest`, `gemini-3.7-flash`, `gemini-3.8-flash`, `gemini-flash-latest`, `gemini-3.1-pro-preview`, `gemini-2.5-flash`, `gemini-2.5-pro`                                               | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`    | `generationConfig.responseMimeType = "application/json"` + `responseSchema` |
| **Anthropic Claude**          | `claude-haiku-5-5`          | `claude-haiku-5-5`, `claude-sonnet-5-5`, `claude-opus-5-5`, `claude-fable-5-2`, `claude-sonnet-4-6`                                                                                                                              | `POST https://api.anthropic.com/v1/messages`                                              | Prompt-enforced JSON + fence stripping                                      |
| **Amazon Bedrock**            | `us.amazon.nova-micro-v1:0` | `us.amazon.nova-micro-v1:0`, `us.amazon.nova-lite-v1:0`, `us.anthropic.claude-haiku-5-5`, `global.anthropic.claude-haiku-5-5`, `us.anthropic.claude-sonnet-5-5`, `us.amazon.nova-pro-v1:0`, `us.meta.llama3-3-70b-instruct-v1:0` | `POST {baseUrl or https://bedrock-runtime.{region}.amazonaws.com}/model/{model}/converse` | Prompt-enforced JSON + fence stripping                                      |
| **DeepSeek**                  | `deepseek-flash`            | `deepseek-flash`, `deepseek-v4-pro`                                                                                                                                                                                              | `POST https://api.deepseek.com/chat/completions`                                          | `response_format = { "type": "json_object" }`                               |
| **OpenAI-Compatible / Local** | `qwen3:8b`                  | `qwen3:8b`, `llama3.3`, `mistral-large-latest`, `deepseek-flash`                                                                                                                                                                 | `POST {baseUrl}/chat/completions` (default `http://localhost:11434/v1`)                   | `response_format = { "type": "json_object" }`                               |

## Adapter Details

### OpenAI (`frontend/src/provider/openaiProvider.ts`)

- Authenticates with `Authorization: Bearer <apiKey>`.
- Uses the Responses API (`POST /v1/responses`) with strict JSON schemas from `providerSchemas.ts`.
- `listModels` calls `GET /v1/models` and filters out non-text models (`whisper`, `tts-`, `dall-e`, `gpt-image`, `embedding`, `moderation`, `babbage`, `davinci`, `realtime`, `gpt-live`, `audio`, `transcribe`, `sora`).

### Google Gemini (`frontend/src/provider/geminiProvider.ts`)

- Authenticates with the `x-goog-api-key` header on both `generateContent` and `listModels` (API keys are never sent in URL query strings).
- Converts shared JSON schemas via `toGeminiSchema()` (removing `additionalProperties`) and enforces `generationConfig.responseMimeType = "application/json"`.
- `listModels` filters for `generateContent` support and excludes non-text image, TTS, transcription, robotics, and computer-use variants.

### Anthropic Claude (`frontend/src/provider/claudeProvider.ts`)

- Authenticates with `x-api-key`, `anthropic-version: 2023-06-01`, and `anthropic-dangerous-direct-browser-access: true` (required by Anthropic for browser-direct BYOK requests).
- Supports live model discovery via `GET https://api.anthropic.com/v1/models`.
- Displays a connection notice recommending personal keys on trusted devices with memory-only storage.

### Amazon Bedrock (`frontend/src/provider/bedrockProvider.ts`)

- Uses Amazon Bedrock's Bearer Token authentication (`Authorization: Bearer <apiKey>`) against the unified Converse API (`/model/{modelId}/converse`), supporting Anthropic Claude, Amazon Nova, and Meta Llama inference profiles with a single payload format.
- Provides an AWS region selector (`us-east-1`, `us-west-2`, `eu-west-1`, `eu-central-1`, `ap-southeast-1`, `ap-northeast-1`, `sa-east-1`).
- **Browser CORS note:** Native `bedrock-runtime.{region}.amazonaws.com` endpoints do not send browser CORS headers. Supply an optional API Gateway or CORS proxy URL in **Endpoint base URL** when running from a browser.

### DeepSeek (`frontend/src/provider/deepseekProvider.ts`)

- Targets the current active DeepSeek V4 models (`deepseek-flash`, `deepseek-v4-pro`); legacy `deepseek-chat` and `deepseek-reasoner` aliases were retired in July 2026.
- Sends `response_format: { type: "json_object" }` on workflow calls and supports `GET https://api.deepseek.com/models`.

### OpenAI-Compatible / Local (`frontend/src/provider/openaiCompatibleProvider.ts`)

- Allows connecting to local inference servers (Ollama, LM Studio, vLLM) or hosted aggregators (OpenRouter, Groq) by configuring **Endpoint base URL**.
- API key is optional: when omitted, no `Authorization` header is sent.
- Supports `GET {baseUrl}/models` and `POST {baseUrl}/chat/completions`.

## Reliability & Cancellation

- **Transient retries:** `fetchWithRetry()` retries HTTP `429`, `502`, `503`, and `504` up to 2 times with exponential backoff (respecting `Retry-After` when present and aborting immediately on `AbortSignal`). Connection tests retry `502/503/504` once for Gemini while failing fast on `401/403/429`.
- **Parallel candidate workflows:** `createStandardWorkflows()` executes `candidateReview` and `candidateToolkit` concurrently with `Promise.all`.
- **Resilient HR batching:** `runHrRankingUseCase()` processes up to 3 CVs concurrently. Non-auth single-CV failures are isolated as manual-review entries rather than aborting the entire batch; `auth` and `AbortError` failures stop immediately.
- **User cancellation:** All setup, retest, Candidate Review, and HR Ranking requests hold an `AbortController` ref aborted on unmount or when clicking **Cancel**.
