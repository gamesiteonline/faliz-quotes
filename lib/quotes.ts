export type Quote = { id: string; text: string; author: string; category: string };

// A small curated seed, not a claim that one million quotes are already populated.
const seed: Omit<Quote, "id">[] = [
  { text: "A little patience can make room for a better answer.", author: "FALIZ", category: "Wisdom" },
  { text: "Begin where your feet are; the next step will meet you there.", author: "FALIZ", category: "Growth" },
  { text: "Rest is part of the work of becoming.", author: "FALIZ", category: "Mindfulness" },
  { text: "You do not have to see the whole road to choose a kind direction.", author: "FALIZ", category: "Hope" },
  { text: "Small promises kept to yourself build a quiet kind of trust.", author: "FALIZ", category: "Growth" },
  { text: "Let the day be a page, not a verdict.", author: "FALIZ", category: "Mindfulness" },
  { text: "Courage can sound like a calm yes to the next right thing.", author: "FALIZ", category: "Courage" },
  { text: "What you tend with care has a way of finding light.", author: "FALIZ", category: "Hope" },
  { text: "A clear heart is a better compass than a hurried map.", author: "FALIZ", category: "Wisdom" },
  { text: "You are allowed to grow at the speed of roots.", author: "FALIZ", category: "Growth" },
  { text: "Notice the quiet good that did not ask to be noticed.", author: "FALIZ", category: "Gratitude" },
  { text: "Gentleness is strength that has learned where to land.", author: "FALIZ", category: "Courage" },
  { text: "Make room for wonder; it is one way the mind breathes.", author: "FALIZ", category: "Mindfulness" },
  { text: "Even a soft beginning is still a beginning.", author: "FALIZ", category: "Hope" },
  { text: "The life you shape is made of ordinary moments held with intention.", author: "FALIZ", category: "Wisdom" },
  { text: "Gratitude does not erase the hard; it helps you see beyond it.", author: "FALIZ", category: "Gratitude" },
  { text: "Keep going gently; steady is a beautiful way to arrive.", author: "FALIZ", category: "Courage" },
  { text: "Peace often begins with one honest breath.", author: "FALIZ", category: "Mindfulness" },
];

const fingerprint = (text: string) => text.normalize("NFKC").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const seen = new Set<string>();
export const quotes: Quote[] = seed.flatMap((item) => {
  const key = fingerprint(item.text);
  if (!key || seen.has(key)) return [];
  seen.add(key);
  return [{ ...item, id: key.replaceAll(" ", "-") }];
});
export const categories = ["All", ...Array.from(new Set(quotes.map((quote) => quote.category)))];

export function getDailyQuote(date = new Date()): Quote {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return quotes[((day % quotes.length) + quotes.length) % quotes.length];
}
