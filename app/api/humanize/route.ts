import { buildSystemPrompt } from "@/lib/prompts";
import { MAX_CHUNK_WORDS, isTone, isUseCase } from "@/lib/options";
import { countWords } from "@/lib/text";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
// llama-3.3-70b-versatile was shut down by Groq on 2026-08-16; gpt-oss-120b is Groq's recommended replacement.
// Set GROQ_MODEL to switch models without a code change.
const DEFAULT_MODEL = "openai/gpt-oss-120b";

function json(data: unknown, status: number, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}

/** Turn Groq's OpenAI-style SSE stream into a plain-text stream of content deltas. */
function sseToText(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const reader = body.getReader();
  let buffer = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            return;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          let emitted = false;
          for (const raw of lines) {
            const line = raw.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") {
              controller.close();
              await reader.cancel().catch(() => {});
              return;
            }
            try {
              const parsed = JSON.parse(data);
              if (parsed.error) {
                controller.error(new Error(parsed.error.message ?? "Upstream stream error"));
                return;
              }
              const delta: unknown = parsed.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta) {
                controller.enqueue(encoder.encode(delta));
                emitted = true;
              }
            } catch {
              // Ignore keep-alives and partial/non-JSON lines.
            }
          }
          if (emitted) return; // let the consumer pull again
        }
      } catch (err) {
        controller.error(err);
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}

export async function POST(req: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return json({ error: "The server is missing GROQ_API_KEY. Add it to your environment variables." }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const { text, tone, useCase } = body;
  const part = Number(body.part ?? 1);
  const totalParts = Number(body.totalParts ?? 1);

  if (typeof text !== "string" || !text.trim()) return json({ error: "Please provide some text." }, 400);
  if (countWords(text) > MAX_CHUNK_WORDS) return json({ error: "Text chunk is too long." }, 413);
  if (!isTone(tone)) return json({ error: "Unknown tone." }, 400);
  if (!isUseCase(useCase)) return json({ error: "Unknown use case." }, 400);
  if (!Number.isInteger(part) || !Number.isInteger(totalParts) || part < 1 || totalParts < part || totalParts > 50) {
    return json({ error: "Invalid chunk position." }, 400);
  }

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL;
  // gpt-oss models reason before answering: keep that short and out of the output.
  const reasoningOptions = model.startsWith("openai/gpt-oss")
    ? { reasoning_effort: "low", include_reasoning: false }
    : {};

  let upstream: Response;
  try {
    upstream = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        ...reasoningOptions,
        stream: true,
        temperature: 0.7,
        max_completion_tokens: 8192,
        messages: [
          { role: "system", content: buildSystemPrompt(tone, useCase, part, totalParts) },
          { role: "user", content: text },
        ],
      }),
      signal: req.signal,
    });
  } catch (err) {
    console.error("Groq request failed", err);
    return json({ error: "Could not reach the AI service. Please try again." }, 502);
  }

  if (upstream.status === 429) {
    const retryAfter = upstream.headers.get("retry-after");
    await upstream.body?.cancel().catch(() => {});
    return json(
      { error: "rate_limited", retryAfter: retryAfter ? Number(retryAfter) : null },
      429,
      retryAfter ? { "Retry-After": retryAfter } : {},
    );
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    console.error(`Groq error ${upstream.status} (model ${model}): ${detail.slice(0, 500)}`);
    if (upstream.status === 401) {
      return json({ error: "The Groq API key was rejected. Check GROQ_API_KEY in your hosting settings." }, 502);
    }
    if (upstream.status === 404 || /model_not_found|decommissioned/i.test(detail)) {
      return json({ error: `The AI model "${model}" is not available on Groq. Set GROQ_MODEL to a current model.` }, 502);
    }
    return json({ error: `The AI service returned an error (${upstream.status}). Please try again.` }, 502);
  }

  return new Response(sseToText(upstream.body), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
