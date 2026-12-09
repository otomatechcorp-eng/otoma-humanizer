import Humanizer from "@/components/Humanizer";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
        <a href="/" className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="grid size-8 place-items-center rounded-lg bg-accent font-display text-lg font-semibold text-white"
          >
            O
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">Otoma Humanizer</span>
        </a>
        <ThemeToggle />
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-12 sm:px-6">
        <section className="mx-auto max-w-3xl pt-6 pb-8 text-center sm:pt-10 sm:pb-10">
          <h1 className="font-display text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
            Make robotic drafts sound like <em className="text-accent not-italic">you</em>.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-pretty text-stone-600 sm:text-lg dark:text-stone-400">
            Paste a stiff draft and get clear, natural writing for emails, marketing copy, property listings,
            LinkedIn posts and assignments.
          </p>
          <p className="mt-4 text-sm font-medium text-stone-500 dark:text-stone-400">
            Completely free · No sign-up · No limits
          </p>
        </section>

        <Humanizer />
      </main>

      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-500 dark:border-stone-800 dark:text-stone-400">
        by <span className="font-medium text-stone-700 dark:text-stone-300">Otoma Tech Corp</span>
      </footer>
    </div>
  );
}
