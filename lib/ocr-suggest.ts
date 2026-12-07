import type { ArchiveTypeCode } from "@/lib/archive";
import type { CurrencyCode } from "@/lib/currency";

export type Suggestions = {
  type?: ArchiveTypeCode;
  number?: string;
  documentDate?: string;
  customerName?: string;
  amount?: string;
  currency?: CurrencyCode;
};

const TYPE_WORDS: [ArchiveTypeCode, RegExp][] = [
  ["WORK_COMPLETION_CERTIFICATE", /completion\s+certificate|certificate\s+of\s+completion/i],
  ["PURCHASE_ORDER", /purchase\s+order/i],
  ["RECEIPT", /\breceipt\b/i],
  ["INVOICE", /\binvoice\b/i],
  ["QUOTE", /\bquot(e|ation)\b/i],
];

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function isoDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid && year >= 1990 && year <= 2100 ? date.toISOString().slice(0, 10) : undefined;
}

/** First date in the text. Numeric dates are read day-first (15/03/2022). */
function findDate(text: string) {
  const month = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  const patterns: [RegExp, (m: RegExpMatchArray) => string | undefined][] = [
    [/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/, (m) => isoDate(+m[1], +m[2], +m[3])],
    [/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/, (m) => isoDate(+m[3], +m[2], +m[1])],
    [
      /\b(\d{1,2})(?:st|nd|rd|th)?[\s-]+([A-Za-z]{3,9})\.?,?[\s-]+(\d{4})\b/,
      (m) => isoDate(+m[3], month(m[2]), +m[1]),
    ],
    [
      /\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/,
      (m) => isoDate(+m[3], month(m[1]), +m[2]),
    ],
  ];
  for (const [pattern, toIso] of patterns) {
    const match = text.match(pattern);
    const date = match && toIso(match);
    if (date) return date;
  }
}

function findNumber(text: string) {
  const labelled =
    /\b(?:invoice|quotation|quote|receipt|certificate|purchase\s+order|order|po|ref(?:erence)?)[ \t]*(?:(?:no|number|ref)\b\.?|#)?[ \t]*[:#]?[ \t]*([A-Z0-9][A-Z0-9/_.-]*\d[A-Z0-9/_-]*)/gi;
  for (const match of text.matchAll(labelled)) {
    // A date after the label ("Invoice 15/03/2022") is not a document number.
    if (!findDate(match[1])) return match[1];
  }
}

function findAmount(lines: string[]) {
  const labels = [/grand\s+total/i, /(total\s+amount|amount\s+(due|received|payable)|net\s+total)/i, /\btotal\b/i];
  for (const label of labels) {
    for (const line of [...lines].reverse()) {
      if (!label.test(line) || /sub[\s-]?total/i.test(line)) continue;
      const numbers = line.match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g);
      if (numbers) return numbers[numbers.length - 1].replace(/,/g, "");
    }
  }
}

function findCurrency(text: string): CurrencyCode | undefined {
  const patterns: [CurrencyCode, RegExp][] = [
    ["QAR", /\bQAR\b|\bQ\.?R\.?(?=\s*\d)/],
    ["AED", /\bAED\b/],
    ["KWD", /\bKWD\b|\bK\.?D\.?(?=\s*\d)/],
    ["GBP", /\bGBP\b|£/],
    ["USD", /\bUSD\b|\$/],
  ];
  return patterns.find(([, p]) => p.test(text))?.[0];
}

/** Best guesses from OCR text. Everything is shown to the user to check before saving. */
export function suggestFields(text: string, knownCustomers: string[]): Suggestions {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  // The title usually appears before any passing mention of another document.
  const type = TYPE_WORDS.map(([code, pattern]) => ({ code, at: text.search(pattern) }))
    .filter((t) => t.at >= 0)
    .sort((a, b) => a.at - b.at)[0]?.code;

  const known = knownCustomers.find((name) => text.toLowerCase().includes(name.toLowerCase()));
  const labelled = text.match(
    /^[ \t]*(?:bill(?:ed)?\s+to|quoted\s+to|received\s+from|customer(?:\s+name)?|client|m\/s|to)[ \t]*[:.-][ \t]*(.+)$/im,
  )?.[1];

  const dateLine = lines.find((l) => /\bdate\b/i.test(l) && findDate(l));

  return {
    type,
    number: findNumber(text),
    documentDate: findDate(dateLine ?? text),
    customerName: known ?? labelled?.split(/ {3,}/)[0].trim().slice(0, 200),
    amount: findAmount(lines),
    currency: findCurrency(text),
  };
}
