/** Pure sentence practice rules. All offsets refer to the original input string. */

const SMART_QUOTES = /[\u2018\u2019\u201B\u02BC]/g;
const SMART_DOUBLE_QUOTES = /[\u201C\u201D]/g;

export function normalizeSentence(value) {
  return String(value)
    .replace(SMART_QUOTES, "'")
    .replace(SMART_DOUBLE_QUOTES, '"')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/([.!?]+)(["']?)$/u, '$2')
    .trim()
    .toLocaleLowerCase('en');
}

/** Tokenize for comparison while retaining original character ranges for the UI. */
export function tokenize(value) {
  const source = String(value);
  const matches = [...source.matchAll(/\S+/gu)];
  return matches.map((match, index) => {
    let comparable = match[0]
      .replace(SMART_QUOTES, "'")
      .replace(SMART_DOUBLE_QUOTES, '"')
      .toLocaleLowerCase('en');
    if (index === matches.length - 1) comparable = comparable.replace(/([.!?]+)(["']?)$/u, '$2');
    return {
      text: match[0],
      comparable,
      start: match.index,
      end: match.index + match[0].length
    };
  });
}

/** Minimum-edit alignment. Equal words cost 0; other operations cost 1. */
export function alignTokens(input, target, { prefix = false } = {}) {
  const left = input.map(token => typeof token === 'string' ? token : token.comparable);
  const right = target.map(token => typeof token === 'string' ? token : token.comparable);
  const rows = left.length + 1;
  const cols = right.length + 1;
  const dp = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i++) dp[i][0] = i;
  for (let j = 0; j < cols; j++) dp[0][j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1),
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1
      );
    }
  }

  const operations = [];
  let i = left.length;
  let j = right.length;
  if (prefix) {
    // During recall, future target words are not omissions yet. Choose the
    // longest equally good prefix so a changed final word stays in place.
    for (let candidate = 0; candidate <= right.length; candidate++) {
      if (dp[i][candidate] <= dp[i][j]) j = candidate;
    }
  }
  while (i > 0 || j > 0) {
    // Prefer exact anchors, then a changed word, then a gap in the input.
    if (i > 0 && j > 0 && left[i - 1] === right[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      operations.push({ type: 'match', inputIndex: i - 1, targetIndex: j - 1 });
      i--; j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      operations.push({ type: 'substitution', inputIndex: i - 1, targetIndex: j - 1 });
      i--; j--;
    } else if (j > 0 && dp[i][j] === dp[i][j - 1] + 1) {
      operations.push({ type: 'deletion', inputIndex: null, targetIndex: j - 1 });
      j--;
    } else {
      operations.push({ type: 'insertion', inputIndex: i - 1, targetIndex: null });
      i--;
    }
  }
  return operations.reverse();
}

export function isComplete(input, english) {
  return normalizeSentence(input) === normalizeSentence(english);
}

/** A word becomes eligible after a space, or when the user submits with Enter. */
export function analyzeInput(input, english, { submitted = false, caretIndex = null } = {}) {
  const tokens = tokenize(input);
  const targetTokens = tokenize(english);
  const alignment = alignTokens(tokens, targetTokens, { prefix: !submitted });
  const caret = caretIndex === null ? null : Math.max(0, Math.min(caretIndex, input.length));
  const activeIndex = !submitted && caret !== null
    ? tokens.findIndex(token => caret >= token.start && caret <= token.end)
    : -1;
  const wordStates = tokens.map((token, index) => {
    const operation = alignment.find(item => item.inputIndex === index);
    const leftWord = /\s/u.test(input[token.end] ?? '');
    const eligible = submitted || (leftWord && index !== activeIndex);
    return {
      ...token,
      index,
      eligible,
      type: eligible ? operation.type : 'pending',
      targetIndex: operation.targetIndex
    };
  });
  return {
    complete: isComplete(input, english),
    tokens,
    targetTokens,
    alignment,
    wordStates,
    missing: submitted ? alignment.filter(item => item.type === 'deletion') : [],
    errors: submitted ? alignment.filter(item => item.type !== 'match') : []
  };
}

/** Choose the word under the caret during recall; choose an unresolved word after Enter. */
export function determineCurrentTarget(input, english, { submitted = false, caretIndex = input.length } = {}) {
  const analysis = analyzeInput(input, english, { submitted });
  const { tokens, targetTokens, alignment } = analysis;
  if (!targetTokens.length) return null;

  if (submitted) {
    const issue = alignment.find(item => item.type === 'substitution' || item.type === 'deletion');
    if (issue) return { index: issue.targetIndex, word: hintWord(targetTokens[issue.targetIndex]), operation: issue };
    const extra = alignment.find(item => item.type === 'insertion');
    if (!extra) return null;
    const next = alignment.find(item => item.inputIndex > extra.inputIndex && item.targetIndex !== null);
    const index = next?.targetIndex ?? targetTokens.length - 1;
    return { index, word: hintWord(targetTokens[index]), operation: extra };
  }

  const caret = Math.max(0, Math.min(caretIndex, input.length));
  const current = tokens.findIndex(token => caret >= token.start && caret <= token.end);
  if (current !== -1) {
    const operation = alignment.find(item => item.inputIndex === current);
    if (operation?.targetIndex !== null && operation?.targetIndex !== undefined) {
      const index = operation.targetIndex;
      return { index, word: hintWord(targetTokens[index]), operation };
    }
    // A surplus word has no matching target: continue from its previous anchor.
  }

  const previous = [...alignment].reverse().find(item =>
    item.inputIndex !== null && tokens[item.inputIndex].end <= caret && item.targetIndex !== null
  );
  const index = previous ? previous.targetIndex + 1 : 0;
  if (index >= targetTokens.length) return null;
  return { index, word: hintWord(targetTokens[index]), operation: null };
}

function hintWord(token) {
  return token.text.replace(/([.!?]+)(["']?)$/u, '$2');
}

export function getHint(word, level) {
  if (!word || level < 1 || level > 3) return '';
  if (level === 3) return word;
  const letters = Array.from(word);
  const reveal = level === 1 ? 1 : Math.min(letters.length, letters.length <= 4 ? 2 : 3);
  const prefix = letters.slice(0, reveal).join('');
  const blanks = letters.slice(reveal).map(() => '_');
  return [prefix, ...blanks].join(' ');
}

/** Locate only the unresolved word (or missing-word gap) for a correction hint. */
export function getCorrectionRange(input, english, target) {
  const analysis = analyzeInput(input, english, { submitted: true });
  const operation = target?.operation;
  if (operation?.type === 'substitution') {
    const token = analysis.tokens[operation.inputIndex];
    return { start: token.start, end: token.end };
  }
  if (operation?.type === 'deletion') {
    const location = analysis.alignment.findIndex(item =>
      item.type === 'deletion' && item.targetIndex === operation.targetIndex
    );
    const next = analysis.alignment.slice(location + 1).find(item => item.inputIndex !== null);
    const at = next ? analysis.tokens[next.inputIndex].start : input.length;
    return { start: at, end: at };
  }
  return null;
}

/** Replace one current word, or insert a missing one, without touching surrounding text. */
export function applyFullWordHint(input, word, { caretIndex = input.length, range = null } = {}) {
  const caret = Math.max(0, Math.min(caretIndex, input.length));
  const current = tokenize(input).find(token => caret >= token.start && caret <= token.end);
  const start = range ? range.start : (current?.start ?? caret);
  const end = range ? range.end : (current?.end ?? caret);
  const before = input.slice(0, start);
  const after = input.slice(end);
  const lead = before.length && !/\s$/u.test(before) ? ' ' : '';
  const trail = after.length && /\s/u.test(after[0]) ? '' : ' ';
  const text = before + lead + word + trail + after;
  let nextCaret = (before + lead + word + trail).length;
  if (!trail && after.length) {
    const whitespace = after.match(/^\s+/u)?.[0] ?? '';
    nextCaret += whitespace.length;
  }
  return { text, caretIndex: nextCaret };
}
