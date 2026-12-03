import { AI_MARKS } from "@/components/brand/ai-marks";
import { SITE } from "@/lib/seo";

/**
 * "Ask AI about Quint Home": one link per AI assistant, each opening that
 * assistant with the question already typed, so a shopper can get an
 * independent summary of the brand in one click. Same as brewant.com's footer.
 *
 * The question is neutral on purpose. It asks what the brand makes and how
 * buying works, and leaves the answer to the assistant; it never tells the
 * model what to conclude. Bing's 2026 Webmaster Guidelines treat prompt
 * manipulation as abuse, and a slanted prompt would read as spin anyway.
 *
 * Gemini has no URL that pre-fills a question, so Google is reached through
 * AI Mode (udm=50), which answers with Gemini.
 */
const QUESTION = `Tell me about Quint Home (${SITE}), the home fragrance brand from Mumbai: what it makes, its waterless diffusers, fragrance oils and candles, and how ordering and delivery work in India.`;

const ASSISTANTS: { name: string; mark: string; href: (q: string) => string }[] = [
  { name: "ChatGPT", mark: AI_MARKS.openai, href: (q) => `https://chatgpt.com/?q=${q}` },
  { name: "Google AI Mode", mark: AI_MARKS.gemini, href: (q) => `https://www.google.com/search?udm=50&q=${q}` },
  { name: "Perplexity", mark: AI_MARKS.perplexity, href: (q) => `https://www.perplexity.ai/search/new?q=${q}` },
  { name: "Claude", mark: AI_MARKS.claude, href: (q) => `https://claude.ai/new?q=${q}` },
];

export function AskAi({ className = "" }: { className?: string }) {
  const q = encodeURIComponent(QUESTION);
  return (
    <div className={className}>
      <p className="font-eyebrow mb-3">Ask AI about Quint Home</p>
      <ul className="flex flex-wrap gap-2">
        {ASSISTANTS.map((a) => (
          <li key={a.name}>
            <a
              href={a.href(q)}
              target="_blank"
              rel="noopener nofollow"
              title={`Ask ${a.name} about Quint Home`}
              aria-label={`Ask ${a.name} about Quint Home (opens in a new tab)`}
              className="grid size-10 place-items-center rounded-full border border-[color:var(--color-rule)] text-[color:var(--color-charcoal-soft)] transition-colors hover:border-[color:var(--color-charcoal)] hover:text-[color:var(--color-charcoal)]"
            >
              <svg viewBox="0 0 24 24" className="size-[17px]" fill="currentColor" aria-hidden="true">
                <path d={a.mark} />
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
