const tokenPattern = /[\p{Script=Latin}\p{N}]+(?:['’\-–][\p{Script=Latin}\p{N}]+)*/gu;

export function learningTokens(value) {
  return [...value.matchAll(tokenPattern)];
}

export function normalizeLearningText(value) {
  return value.normalize("NFKC").toLowerCase().replaceAll("’", "'").replaceAll("–", "-");
}
