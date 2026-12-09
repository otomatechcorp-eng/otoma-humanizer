"use client";

import { diffWords } from "diff";
import { useMemo } from "react";

export default function CompareView({ original, rewritten }: { original: string; rewritten: string }) {
  const { parts, changedPct } = useMemo(() => {
    const parts = diffWords(original, rewritten);
    let kept = 0;
    let total = 0;
    for (const p of parts) {
      const n = p.value.trim() ? p.value.trim().split(/\s+/).length : 0;
      if (!p.added) total += n; // words of the original
      if (!p.added && !p.removed) kept += n;
    }
    return { parts, changedPct: total ? Math.round(((total - kept) / total) * 100) : 0 };
  }, [original, rewritten]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm bg-rose-200 dark:bg-rose-900" /> Removed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm bg-emerald-200 dark:bg-emerald-900" /> Added
        </span>
        <span className="ml-auto font-medium">{changedPct}% of original words changed</span>
      </div>
      <div className="text-[15px] leading-7 whitespace-pre-wrap">
        {parts.map((p, i) =>
          p.added ? (
            <ins
              key={i}
              className="rounded-sm bg-emerald-100 text-emerald-900 no-underline dark:bg-emerald-950 dark:text-emerald-200"
            >
              {p.value}
            </ins>
          ) : p.removed ? (
            <del
              key={i}
              className="rounded-sm bg-rose-100 text-rose-800 decoration-rose-400 dark:bg-rose-950 dark:text-rose-300"
            >
              {p.value}
            </del>
          ) : (
            <span key={i}>{p.value}</span>
          ),
        )}
      </div>
    </div>
  );
}
