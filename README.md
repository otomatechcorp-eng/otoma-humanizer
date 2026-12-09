# Otoma Humanizer

A free AI writing tool that turns stiff, robotic drafts into clear, natural writing for emails, marketing copy, property listings, LinkedIn posts and assignments. No sign-up, no rate limits.

Built with Next.js 15 (App Router), TypeScript and Tailwind CSS. Rewriting is done by the Groq API (`openai/gpt-oss-120b` by default) through a server-side route, so the API key never reaches the browser.

> Groq shut down `llama-3.3-70b-versatile` on 16 August 2026, so the app uses Groq's recommended replacement. To use a different model, set the optional `GROQ_MODEL` environment variable (see https://console.groq.com/docs/models). No code change is needed.

## Features

- Two-panel editor (draft on the left, result on the right) with live word counts
- Up to 5,000 words per run. Above that, a warning is shown and the button is disabled
- Long text is split into ~800-word chunks at paragraph boundaries, rewritten in order and streamed into the output with a "Chunk 2 of 6…" progress indicator
- Automatic retry with exponential backoff (up to 3 retries) when Groq returns 429, with a "Busy, retrying…" message
- Tones: Professional, Friendly, Persuasive, Simple
- Use cases: Email, Marketing copy, Property listing, LinkedIn post, Assignment (each with a one-click example; Assignment keeps citations and references intact)
- Copy to clipboard, Clear, Stop, and a Compare view that highlights added and removed words
- Responsive layout and a dark mode toggle that remembers your choice

## Local setup

Requirements: Node.js 18.18 or newer, and a free Groq API key from https://console.groq.com/keys.

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
```

Open `.env.local` and paste your key:

```
GROQ_API_KEY=gsk_your_key_here
```

Then start the dev server:

```bash
npm run dev
```

Visit http://localhost:3000.

To check a production build locally:

```bash
npm run build
npm start
```

## Deploy to Vercel

1. Push this project to a GitHub repository.
2. Go to https://vercel.com/new and import the repository. Vercel detects Next.js automatically; keep the default build settings.
3. Under **Environment Variables**, add `GROQ_API_KEY` with your Groq key (for Production, Preview and Development).
4. Click **Deploy**.

If you add or change the key after the first deploy, redeploy (Deployments → ⋯ → Redeploy) so the new value is picked up.

Using the Vercel CLI instead:

```bash
npm i -g vercel
vercel                       # link and create a preview deployment
vercel env add GROQ_API_KEY  # paste the key when prompted
vercel --prod
```

## Deploy to Netlify

1. Go to https://app.netlify.com/start, choose **Import from Git → GitHub** and pick this repository. Netlify detects Next.js automatically; keep the default build settings.
2. Under **Environment variables**, add `GROQ_API_KEY` with your Groq key (and `GROQ_MODEL` only if you want a different model).
3. Click **Deploy**. If you add or change a variable later, use **Deploys → Trigger deploy → Deploy site** so it takes effect.

## Project structure

```
app/
  api/humanize/route.ts   Server route: validates input, calls Groq, streams plain text back
  layout.tsx              Fonts, metadata, theme bootstrapping
  page.tsx                Page shell (header, hero, footer)
components/
  Humanizer.tsx           Editor UI, chunking loop, streaming, 429 retry/backoff
  CompareView.tsx         Word-level diff between draft and result
  ThemeToggle.tsx         Dark mode toggle
lib/
  options.ts              Tones, use cases, limits, example drafts
  prompts.ts              System prompt builder
  text.ts                 Word counting and paragraph-aware chunking
```

## Credits

The list of AI-writing patterns in the system prompt (`lib/prompts.ts`) is adapted from [blader/humanizer](https://github.com/blader/humanizer) (MIT license), which is in turn based on Wikipedia's "Signs of AI writing" guide.

## Notes

- "No rate limits" refers to the app itself. Groq's own account limits still apply; when they are hit the app backs off and retries automatically. For heavy traffic, use a Groq plan with higher limits.
- The API route rejects requests over 1,500 words per chunk, so the endpoint can't be used for oversized prompts.

---

by Otoma Tech Corp
