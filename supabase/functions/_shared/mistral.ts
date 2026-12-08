export const mistralModel = "mistral-small-latest";

const mistralChatCompletionsUrl = "https://api.mistral.ai/v1/chat/completions";

export interface MistralMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface MistralCompletionRequest {
  apiKey: string;
  messages: MistralMessage[];
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  jsonMode?: boolean;
}

export function requestMistralCompletion(request: MistralCompletionRequest): Promise<Response> {
  return fetch(mistralChatCompletionsUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${request.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: mistralModel,
      temperature: request.temperature,
      max_tokens: request.maxTokens,
      ...(request.jsonMode ? { response_format: { type: "json_object" } } : {}),
      messages: request.messages,
    }),
    signal: AbortSignal.timeout(request.timeoutMs),
  });
}

export async function readMistralReply(response: Response): Promise<string | null> {
  const completion = await response.json();
  const content = completion?.choices?.[0]?.message?.content;
  return typeof content === "string" && content.trim() ? content.trim() : null;
}
