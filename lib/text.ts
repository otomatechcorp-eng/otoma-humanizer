export function countWords(text: string): number {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}

/** Split one oversized paragraph into sentence groups of at most `target` words. */
function splitLongParagraph(paragraph: string, target: number): string[] {
  const sentences = paragraph.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [paragraph];
  const pieces: string[] = [];
  let current: string[] = [];
  let currentWords = 0;

  const flush = () => {
    if (current.length) pieces.push(current.join("").trim());
    current = [];
    currentWords = 0;
  };

  for (const sentence of sentences) {
    const w = countWords(sentence);
    if (w > target) {
      // A single enormous "sentence": fall back to a hard split by words.
      flush();
      const words = sentence.trim().split(/\s+/);
      for (let i = 0; i < words.length; i += target) {
        pieces.push(words.slice(i, i + target).join(" "));
      }
      continue;
    }
    if (currentWords + w > target && current.length) flush();
    current.push(sentence);
    currentWords += w;
  }
  flush();
  return pieces.filter(Boolean);
}

/**
 * Split text into ~`target`-word chunks at paragraph boundaries.
 * Paragraphs are kept whole unless one is longer than the target on its own.
 */
export function splitIntoChunks(text: string, target: number): string[] {
  const paragraphs = text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const units = paragraphs.flatMap((p) =>
    countWords(p) > target ? splitLongParagraph(p, target) : [p],
  );

  const chunks: string[] = [];
  let current: string[] = [];
  let currentWords = 0;

  for (const unit of units) {
    const w = countWords(unit);
    if (currentWords + w > target && current.length) {
      chunks.push(current.join("\n\n"));
      current = [];
      currentWords = 0;
    }
    current.push(unit);
    currentWords += w;
  }
  if (current.length) chunks.push(current.join("\n\n"));
  return chunks;
}
