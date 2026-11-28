import {
  CONJUNCTIONS,
  CURRENCY_WORDS,
  FILLER_WORDS,
  NUMBER_WORDS,
  SCALE_WORDS,
  UNIT_WORDS,
  normalizeDigits,
} from '../data/dictionaries.js';

/**
 * Converts speech homophones ("to"/"too" -> 2, "for" -> 4) ONLY when directly followed
 * by currency ("rupees", "rs", "₹") or measurement units (kg, g, l, pc).
 */
export function normalizeSpokenNumberHomophones(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const targetLookahead =
    '(?=\\s*(?:₹|(?:rupees?|rs|inr|kg|kilos?|kilograms?|g|gms?|grams?|l|ltrs?|litres?|liters?|pcs?|pieces?|pkts?|packets?)\\b))';
  return raw
    .replace(new RegExp(`\\b(?:to|too)\\b${targetLookahead}`, 'gi'), '2')
    .replace(new RegExp(`\\bfor\\b${targetLookahead}`, 'gi'), '4');
}

/**
 * Normalizes multilingual text for matching while keeping Unicode letters and decimals.
 */
export function normalizeText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const withHomophones = normalizeSpokenNumberHomophones(raw);
  const withAsciiDigits = normalizeDigits(withHomophones).toLowerCase().trim();
  // Replace hyphens/slashes/apostrophes between words with spaces, keep decimal dots between digits
  return withAsciiDigits
    .replace(/(?<!\d)\.(?!\d)/g, ' ')
    .replace(/['’\-_,!?;:()[\]{}₹/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes Levenshtein edit distance between two strings.
 */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Returns similarity score in [0, 1] between two normalized strings.
 */
export function similarityScore(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

/**
 * Parses a sequence of numeric tokens (digits + multilingual number words + scales).
 * Returns { value: number, consumed: number } or null if start does not form a number.
 */
export function parseNumberAtStart(tokens) {
  if (!tokens || tokens.length === 0) return null;

  let total = 0;
  let current = 0;
  let consumed = 0;
  let seenAny = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (/^\d+(\.\d+)?$/.test(tok)) {
      const num = parseFloat(tok);
      if (seenAny && current > 0 && num < 100 && current % 100 === 0) {
        current += num;
      } else if (!seenAny) {
        current = num;
      } else {
        break;
      }
      seenAny = true;
      consumed += 1;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, tok)) {
      const val = NUMBER_WORDS[tok];
      if (!seenAny) {
        current = val;
      } else if (current >= 20 && current % 10 === 0 && val < 10) {
        current += val;
      } else if (current > 0 && current < 1 && val >= 1) {
        current += val;
      } else {
        break;
      }
      seenAny = true;
      consumed += 1;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(SCALE_WORDS, tok)) {
      const scale = SCALE_WORDS[tok];
      if (!seenAny) {
        current = scale;
      } else if (scale === 1000) {
        total += (current || 1) * 1000;
        current = 0;
      } else {
        current = (current || 1) * scale;
      }
      seenAny = true;
      consumed += 1;
      continue;
    }

    break;
  }

  if (!seenAny) return null;
  return { value: total + current, consumed };
}

/**
 * Extracts the first number/number-word phrase anywhere in a normalized string.
 */
export function extractFirstNumber(rawText) {
  const norm = normalizeText(rawText);
  if (!norm) return null;
  const tokens = norm.split(' ');
  for (let i = 0; i < tokens.length; i += 1) {
    const parsed = parseNumberAtStart(tokens.slice(i));
    if (parsed) return parsed.value;
  }
  return null;
}

/**
 * Strips leading add-item filler phrases ("one more", "another", "also", "more")
 * and returns whether an implicit quantity of 1 was indicated.
 */
export function stripLeadingAddFillers(tokens) {
  const next = [...tokens];
  let impliedOne = false;
  let changed = true;

  while (changed && next.length > 0) {
    changed = false;
    if (next[0] === 'one' && next[1] === 'more') {
      next.splice(0, 2);
      impliedOne = true;
      changed = true;
    } else if (
      next[0] === 'another' ||
      next[0] === 'also' ||
      next[0] === 'more'
    ) {
      next.shift();
      impliedOne = true;
      changed = true;
    }
  }

  return { tokens: next, impliedOne };
}

/**
 * Strips leading/trailing numbers, units, and filler tokens from a product phrase.
 */
export function extractQuantityAndItemText(chunk) {
  const norm = normalizeText(chunk);
  if (!norm) return null;

  let tokens = norm.split(' ').filter((t) => t && !CONJUNCTIONS.has(t));
  while (tokens.length > 0 && FILLER_WORDS.has(tokens[0])) {
    tokens.shift();
  }
  while (tokens.length > 0 && FILLER_WORDS.has(tokens[tokens.length - 1])) {
    tokens.pop();
  }

  const strippedLead = stripLeadingAddFillers(tokens);
  tokens = strippedLead.tokens;
  if (tokens.length === 0) return null;

  let qty = null;
  let unit = null;

  // Check leading number (e.g. "2 kg rice" or "2 more mango")
  const lead = parseNumberAtStart(tokens);
  if (lead) {
    qty = lead.value;
    tokens = tokens.slice(lead.consumed);
    if (tokens.length > 0 && tokens[0] === 'more') {
      tokens.shift();
    }
    if (tokens.length > 0 && UNIT_WORDS.has(tokens[0])) {
      unit = tokens.shift();
    }
  } else {
    // Check trailing number/unit (e.g. "rice 2 kg" or "rice 3")
    for (let i = 1; i < tokens.length; i += 1) {
      const tail = parseNumberAtStart(tokens.slice(i));
      if (tail) {
        const after = tokens.slice(i + tail.consumed);
        const onlyUnitsOrCurrency = after.every(
          (w) => UNIT_WORDS.has(w) || CURRENCY_WORDS.has(w) || FILLER_WORDS.has(w)
        );
        if (onlyUnitsOrCurrency) {
          qty = tail.value;
          unit = after.find((w) => UNIT_WORDS.has(w)) || null;
          tokens = tokens.slice(0, i);
          break;
        }
      }
    }
  }

  // Strip stray trailing filler or unit words
  tokens = tokens.filter((t) => !FILLER_WORDS.has(t) && !CURRENCY_WORDS.has(t));
  while (tokens.length > 0 && UNIT_WORDS.has(tokens[0])) {
    if (!unit) unit = tokens[0];
    tokens.shift();
  }

  const itemQuery = tokens.join(' ').trim();
  if (!itemQuery) return null;

  return {
    qty: qty !== null ? qty : 1,
    hasExplicitQty: qty !== null || strippedLead.impliedOne,
    unit,
    itemQuery,
  };
}

/**
 * Matches a spoken item query against catalog items + owner-confirmed learned aliases.
 * Distinguishes exact match, single fuzzy match, multi-candidate ambiguity, and unknown items.
 */
export function matchItem(rawQuery, items, learnedAliases = {}) {
  const query = normalizeText(rawQuery);
  if (!query) return { status: 'unknown', rawQuery };

  // 1. Check owner-confirmed learned aliases first
  if (learnedAliases[query]) {
    const learnedItem = items.find((it) => it.id === learnedAliases[query]);
    if (learnedItem) {
      return { status: 'exact', item: learnedItem, score: 1, matchedVia: query };
    }
  }

  // 2. Exact match on item name or built-in alias
  const exactMatches = items.filter((item) => {
    const candidates = [item.name, ...(item.aliases || [])].map(normalizeText);
    return candidates.includes(query);
  });

  if (exactMatches.length === 1) {
    return { status: 'exact', item: exactMatches[0], score: 1, matchedVia: query };
  }
  if (exactMatches.length > 1) {
    return { status: 'ambiguous', candidates: exactMatches, rawQuery: query };
  }

  // 3. Whole-token prefix/subset check (catches "surf" -> Surf Excel vs Surf Excel Matic)
  const queryTokens = query.split(' ');
  const prefixMatches = items.filter((item) => {
    const itemNameNorm = normalizeText(item.name);
    const nameTokens = itemNameNorm.split(' ');
    return (
      queryTokens.every((qt) => nameTokens.some((nt) => nt === qt || (qt.length >= 3 && nt.startsWith(qt)))) &&
      query.length >= 3
    );
  });

  if (prefixMatches.length > 1) {
    return { status: 'ambiguous', candidates: prefixMatches, rawQuery: query };
  }

  // 4. Fuzzy edit-distance scoring across item names & aliases
  const scored = items
    .map((item) => {
      const variants = [item.name, ...(item.aliases || [])].map(normalizeText);
      let best = 0;
      let bestVariant = item.name;
      for (const variant of variants) {
        const s = similarityScore(query, variant);
        if (s > best) {
          best = s;
          bestVariant = variant;
        }
      }
      return { item, score: best, bestVariant };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored[0];
  const second = scored[1];

  if (!top || top.score < 0.65) {
    // Fall back to single prefix match if available
    if (prefixMatches.length === 1) {
      return { status: 'fuzzy', item: prefixMatches[0], score: 0.86, rawQuery: query };
    }
    return { status: 'unknown', rawQuery: query };
  }

  // Ambiguous if second-best item is nearly tied with top item
  if (second && second.score >= 0.65 && top.score - second.score <= 0.08) {
    return {
      status: 'ambiguous',
      candidates: [top.item, second.item],
      rawQuery: query,
    };
  }

  return {
    status: top.score >= 0.85 ? 'exact' : 'fuzzy',
    item: top.item,
    score: top.score,
    matchedVia: top.bestVariant,
    rawQuery: query,
  };
}

/**
 * Matches a spoken customer name, detecting duplicate first names ("Which Deepak?").
 */
export function matchCustomer(rawName, customers) {
  const cleaned = normalizeText(rawName)
    .replace(/\b(account|khata|udhaar|credit|balance|due|dues|hisab|ka|ki|ke|oda|yude|gadi|s)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return { status: 'unknown', rawQuery: rawName };

  // 1. Exact multi-word full-name match (e.g. "Deepak Verma") wins unambiguously
  const exactFull = customers.filter((c) => normalizeText(c.name) === cleaned);
  if (cleaned.includes(' ') && exactFull.length === 1) {
    return { status: 'exact', customer: exactFull[0] };
  }

  // 2. First-name match (handles "Which Deepak?" even when one customer has only a first name)
  const queryFirst = cleaned.split(' ')[0];
  const firstMatches = customers.filter(
    (c) => normalizeText(c.name).split(' ')[0] === queryFirst
  );
  if (firstMatches.length > 1) {
    return {
      status: 'ambiguous',
      candidates: firstMatches,
      firstName: firstMatches[0].name.split(' ')[0],
    };
  }
  if (exactFull.length === 1) {
    return { status: 'exact', customer: exactFull[0] };
  }
  if (firstMatches.length === 1) {
    return { status: 'exact', customer: firstMatches[0] };
  }

  // 3. Fuzzy name match
  const scored = customers
    .map((c) => ({
      customer: c,
      score: Math.max(
        similarityScore(cleaned, normalizeText(c.name)),
        similarityScore(queryFirst, normalizeText(c.name).split(' ')[0])
      ),
    }))
    .sort((a, b) => b.score - a.score);

  const top = scored[0];
  const second = scored[1];
  if (top && top.score >= 0.75) {
    if (second && second.score >= 0.75 && top.score - second.score <= 0.08) {
      return {
        status: 'ambiguous',
        candidates: [top.customer, second.customer],
        firstName: top.customer.name.split(' ')[0],
      };
    }
    return { status: 'fuzzy', customer: top.customer };
  }

  return { status: 'unknown', rawQuery: cleaned };
}
