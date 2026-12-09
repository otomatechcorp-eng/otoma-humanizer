"use client";

import { useEffect, useRef, useState } from "react";
import CompareView from "./CompareView";
import {
  CHUNK_TARGET_WORDS,
  EXAMPLES,
  MAX_INPUT_WORDS,
  TONES,
  USE_CASES,
  type Tone,
  type UseCase,
} from "@/lib/options";
import { countWords, splitIntoChunks } from "@/lib/text";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1500;
const MAX_DELAY_MS = 20000;

type Progress = { current: number; total: number } | null;

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

async function readError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.error === "string") return data.error;
  } catch {}
  return `Something went wrong (${res.status}). Please try again.`;
}

function Chip({ active, onClick, children, disabled }: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition disabled:opacity-50 ${
        active
          ? "border-accent bg-accent text-white"
          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-700 dark:hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

export default function Humanizer() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [sourceForOutput, setSourceForOutput] = useState(""); // the input the output was made from
  const [tone, setTone] = useState<Tone>("Professional");
  const [useCase, setUseCase] = useState<UseCase>("Email");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<Progress>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"result" | "compare">("result");
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const inputWords = countWords(input);
  const outputWords = countWords(output);
  const overLimit = inputWords > MAX_INPUT_WORDS;
  const canSubmit = !loading && inputWords > 0 && !overLimit;

  useEffect(() => () => abortRef.current?.abort(), []);

  async function humanize() {
    if (!canSubmit) return;
    const chunks = splitIntoChunks(input, CHUNK_TARGET_WORDS);
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setError(null);
    setNotice(null);
    setOutput("");
    setView("result");
    setSourceForOutput(input);

    let finished = "";
    try {
      for (let i = 0; i < chunks.length; i++) {
        setProgress({ current: i + 1, total: chunks.length });
        const prefix = finished ? finished + "\n\n" : "";

        for (let attempt = 0; ; attempt++) {
          const res = await fetch("/api/humanize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: chunks[i], tone, useCase, part: i + 1, totalParts: chunks.length }),
            signal,
          });

          if (res.status === 429) {
            if (attempt >= MAX_RETRIES) {
              throw new Error("The AI service is very busy right now. Please wait a minute and try again.");
            }
            let retryAfter = 0;
            try {
              const data = await res.json();
              if (typeof data?.retryAfter === "number") retryAfter = data.retryAfter * 1000;
            } catch {}
            const delay = Math.min(Math.max(BASE_DELAY_MS * 2 ** attempt, retryAfter), MAX_DELAY_MS);
            setNotice(`Busy, retrying… (attempt ${attempt + 1} of ${MAX_RETRIES})`);
            await sleep(delay, signal);
            continue;
          }

          if (!res.ok || !res.body) throw new Error(await readError(res));
          setNotice(null);

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let chunkOut = "";
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunkOut += decoder.decode(value, { stream: true });
            setOutput(prefix + chunkOut);
          }
          chunkOut += decoder.decode();
          finished = prefix + chunkOut.trim();
          setOutput(finished);
          break;
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        setError(finished ? "Stopped. Showing the parts finished so far." : null);
        setOutput(finished);
      } else {
        setError((err as Error)?.message || "Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
      setProgress(null);
      setNotice(null);
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  function clearAll() {
    abortRef.current?.abort();
    setInput("");
    setOutput("");
    setSourceForOutput("");
    setError(null);
    setView("result");
  }

  async function copy() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = output;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function loadExample() {
    setInput(EXAMPLES[useCase]);
    setError(null);
  }

  const panel =
    "flex min-h-[22rem] flex-col rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:min-h-[30rem]";
  const label = "text-xs font-semibold tracking-wide text-stone-500 uppercase dark:text-stone-400";

  return (
    <div className="space-y-5">
      {/* Options */}
      <div className="grid gap-4 rounded-2xl border border-stone-200 bg-white/60 p-4 sm:p-5 lg:grid-cols-2 dark:border-stone-800 dark:bg-stone-900/50">
        <div>
          <div className={label}>Use case</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {USE_CASES.map((u) => (
              <Chip key={u} active={useCase === u} onClick={() => setUseCase(u)} disabled={loading}>
                {u}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <div className={label}>Tone</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {TONES.map((t) => (
              <Chip key={t} active={tone === t} onClick={() => setTone(t)} disabled={loading}>
                {t}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {/* Panels */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Input */}
        <div className={panel}>
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 px-4 py-3 dark:border-stone-800">
            <span className="text-sm font-semibold">Your draft</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={loadExample}
                disabled={loading}
                className="rounded-md px-2.5 py-1 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
              >
                Try an example
              </button>
              <button
                type="button"
                onClick={clearAll}
                disabled={loading || (!input && !output)}
                className="rounded-md px-2.5 py-1 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-40 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
              >
                Clear
              </button>
            </div>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") humanize();
            }}
            placeholder="Paste a stiff, robotic draft here…"
            aria-label="Text to humanize"
            spellCheck
            className="min-h-0 w-full flex-1 resize-none bg-transparent px-4 py-3 text-[15px] leading-7 outline-none placeholder:text-stone-400 dark:placeholder:text-stone-600"
          />
          <div className="flex items-center justify-between border-t border-stone-100 px-4 py-2.5 text-xs dark:border-stone-800">
            <span
              className={
                overLimit ? "font-semibold text-rose-600 dark:text-rose-400" : "text-stone-500 dark:text-stone-400"
              }
            >
              {inputWords.toLocaleString()} / {MAX_INPUT_WORDS.toLocaleString()} words
            </span>
            <span className="hidden text-stone-400 sm:inline dark:text-stone-500">Ctrl + Enter to humanize</span>
          </div>
        </div>

        {/* Output */}
        <div className={panel}>
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 px-4 py-3 dark:border-stone-800">
            <div role="tablist" className="flex gap-1 rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800">
              {(["result", "compare"] as const).map((v) => (
                <button
                  key={v}
                  role="tab"
                  type="button"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  disabled={v === "compare" && (!output || loading)}
                  className={`rounded-md px-3 py-1 text-sm font-medium transition disabled:opacity-40 ${
                    view === v
                      ? "bg-white text-stone-900 shadow-sm dark:bg-stone-950 dark:text-white"
                      : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white"
                  }`}
                >
                  {v === "result" ? "Humanized" : "Compare"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={copy}
              disabled={!output || loading}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-40 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
                {copied ? (
                  <path d="M20 6 9 17l-5-5" />
                ) : (
                  <>
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </>
                )}
              </svg>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3" aria-live="polite">
            {view === "compare" && output && !loading ? (
              <CompareView original={sourceForOutput} rewritten={output} />
            ) : output ? (
              <p className={`text-[15px] leading-7 whitespace-pre-wrap ${loading ? "stream-caret" : ""}`}>{output}</p>
            ) : loading ? (
              <p className="stream-caret text-[15px] text-stone-400">Rewriting</p>
            ) : (
              <p className="text-[15px] leading-7 text-stone-400 dark:text-stone-600">
                Your humanized text will appear here.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-stone-100 px-4 py-2.5 text-xs dark:border-stone-800">
            <span className="text-stone-500 dark:text-stone-400">{outputWords.toLocaleString()} words</span>
            {loading && progress && (
              <span className="flex items-center gap-2 font-medium text-accent">
                {progress.total > 1 && (
                  <span className="h-1.5 w-20 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                    <span
                      className="block h-full rounded-full bg-accent transition-all"
                      style={{ width: `${((progress.current - 1) / progress.total) * 100}%` }}
                    />
                  </span>
                )}
                Chunk {progress.current} of {progress.total}…
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Status messages */}
      <div className="min-h-6 space-y-2 text-center text-sm">
        {overLimit && (
          <p className="font-medium text-rose-600 dark:text-rose-400">
            Your text is {inputWords.toLocaleString()} words. The limit is {MAX_INPUT_WORDS.toLocaleString()} words per
            run. Please shorten it or split it into parts.
          </p>
        )}
        {notice && <p className="font-medium text-amber-600 dark:text-amber-400">{notice}</p>}
        {error && <p className="font-medium text-rose-600 dark:text-rose-400">{error}</p>}
      </div>

      {/* Action */}
      <div className="flex justify-center">
        {loading ? (
          <button
            type="button"
            onClick={stop}
            className="flex h-12 items-center gap-2.5 rounded-xl border border-stone-300 bg-white px-8 text-base font-semibold text-stone-800 transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
          >
            <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
              <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            Humanizing… Stop
          </button>
        ) : (
          <button
            type="button"
            onClick={humanize}
            disabled={!canSubmit}
            className="h-12 rounded-xl bg-accent px-10 text-base font-semibold text-white shadow-sm transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            Humanize
          </button>
        )}
      </div>
    </div>
  );
}
