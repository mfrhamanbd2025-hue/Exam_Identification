import type { Category, FieldDef, QuizItem } from '../types';

export const PRAISE_LIST = [
  'অভিনন্দন! 🎉',
  'দারুণ হয়েছে! 👏',
  'শাবাশ! 🏆',
  'অসাধারণ! 🔥',
];

export function pickRandomPraise(): string {
  return PRAISE_LIST[Math.floor(Math.random() * PRAISE_LIST.length)];
}

export function isScientificField(categoryId: string, fieldKey: string): boolean {
  return (categoryId === 'crop' || categoryId === 'weed') && fieldKey === 's';
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function flattenCategories(categories: Category[]): QuizItem[] {
  const result: QuizItem[] = [];
  for (const cat of categories) {
    cat.items.forEach((item, index) => {
      result.push({
        id: `${cat.id}-${index}`,
        categoryId: cat.id,
        categoryTitle: cat.title,
        categoryIcon: cat.icon,
        fields: cat.fields,
        v: item.v,
        img: item.img,
        alt: item.alt,
        emoji: item.emoji,
        hint: item.hint,
      });
    });
  }
  return result;
}

export function buildMcqOptions(
  item: QuizItem,
  field: FieldDef,
  allCategories: Category[]
): string[] {
  const correct = item.v[field.k] || '';
  const sameCategory = allCategories.find((c) => c.id === item.categoryId);

  const sameCatPool = new Set<string>();
  if (sameCategory) {
    for (const candidate of sameCategory.items) {
      const val = candidate.v[field.k];
      if (val && val !== correct) {
        sameCatPool.add(val);
      }
    }
  }

  let distractors = shuffleArray([...sameCatPool]).slice(0, 3);

  // If a category has fewer than 3 unique distractors for a field (e.g. man.s),
  // supplement from other categories sharing the same field key so MCQ stays 4-option.
  if (distractors.length < 3) {
    const fallbackPool = new Set<string>();
    for (const cat of allCategories) {
      if (cat.id === item.categoryId) continue;
      for (const candidate of cat.items) {
        const val = candidate.v[field.k];
        if (val && val !== correct && !sameCatPool.has(val)) {
          fallbackPool.add(val);
        }
      }
    }
    const needed = 3 - distractors.length;
    distractors = [...distractors, ...shuffleArray([...fallbackPool]).slice(0, needed)];
  }

  return shuffleArray([correct, ...distractors]);
}

function normalizeShortText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()'"?[\]\\|+<>@]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function extractAcceptedVariants(expected: string, altList?: string[]): string[] {
  const variants = new Set<string>();
  const addVariant = (raw: string) => {
    const norm = normalizeShortText(raw);
    if (norm) variants.add(norm);
  };

  addVariant(expected);

  // Before parentheses: e.g. "Maize (Corn)" -> "Maize"
  const beforeParen = expected.replace(/\([^)]*\)/g, ' ').trim();
  if (beforeParen) addVariant(beforeParen);

  // Inside parentheses: e.g. "Marua (Ragi)" -> "Ragi", skip "syn. E. alba" prefix if present
  const parenMatches = expected.match(/\(([^)]+)\)/g);
  if (parenMatches) {
    for (const match of parenMatches) {
      const inner = match.slice(1, -1).trim();
      addVariant(inner);
      if (/^syn\.?\s+/i.test(inner)) {
        addVariant(inner.replace(/^syn\.?\s+/i, ''));
      }
    }
  }

  // Slash alternatives: e.g. "Kesuti / Kalokeshi"
  if (expected.includes('/')) {
    for (const part of expected.split('/')) {
      addVariant(part);
    }
  }

  if (altList) {
    for (const alt of altList) {
      addVariant(alt);
    }
  }

  return [...variants];
}

export function gradeShortAnswer(
  userInput: string,
  expected: string,
  altList?: string[]
): boolean {
  const normUser = normalizeShortText(userInput);
  if (!normUser) return false;

  const variants = extractAcceptedVariants(expected, altList);
  for (const target of variants) {
    if (normUser === target) return true;
    const maxDist = target.length > 9 ? 2 : 1;
    if (levenshtein(normUser, target) <= maxDist) {
      return true;
    }
  }
  return false;
}

function extractLongKeywords(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()'"?[\]\\|+<>@]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3);
  return [...new Set(cleaned)];
}

export function gradeLongAnswer(userInput: string, expected: string): boolean {
  const userWords = new Set(extractLongKeywords(userInput));
  const targetKeywords = extractLongKeywords(expected);

  if (targetKeywords.length === 0) {
    return normalizeShortText(userInput).length > 0;
  }

  let matched = 0;
  for (const kw of targetKeywords) {
    if (userWords.has(kw)) {
      matched++;
    } else {
      // Allow slight typo (Levenshtein <= 1) for long keywords (>5 chars)
      for (const uw of userWords) {
        if (kw.length > 5 && levenshtein(uw, kw) <= 1) {
          matched++;
          break;
        }
      }
    }
  }

  return matched / targetKeywords.length >= 0.5;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaNumber(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}
