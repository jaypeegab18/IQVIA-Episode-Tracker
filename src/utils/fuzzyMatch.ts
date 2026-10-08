import { ConfiguredPackage } from '../types';

/**
 * Normalizes text for comparison (lowercase, strip special punctuation, collapse spaces)
 */
export function normalizeText(text: string): string {
  if (!text || typeof text !== 'string') return '';
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculates Levenshtein Distance between two strings
 */
export function levenshteinDistance(a: string, b: string): number {
  const an = a ? a.length : 0;
  const bn = b ? b.length : 0;
  if (an === 0) return bn;
  if (bn === 0) return an;

  const matrix = Array(bn + 1)
    .fill(null)
    .map(() => Array(an + 1).fill(null));

  for (let i = 0; i <= an; i += 1) {
    matrix[0][i] = i;
  }
  for (let j = 0; j <= bn; j += 1) {
    matrix[j][0] = j;
  }

  for (let j = 1; j <= bn; j += 1) {
    for (let i = 1; i <= an; i += 1) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[bn][an];
}

/**
 * Calculates similarity between 0 and 1
 */
export function calculateSimilarity(str1: string, str2: string): number {
  if (!str1 || !str2) return 0.0;
  const s1 = normalizeText(String(str1));
  const s2 = normalizeText(String(str2));

  if (s1 === s2) return 1.0;
  if (!s1 || !s2) return 0.0;

  // Substring bonus
  if (s1.includes(s2) || s2.includes(s1)) {
    const minLen = Math.min(s1.length, s2.length);
    const maxLen = Math.max(s1.length, s2.length);
    return Math.max(0.75, minLen / maxLen);
  }

  // Token Jaccard similarity
  const tokens1 = new Set(s1.split(' ').filter(Boolean));
  const tokens2 = new Set(s2.split(' ').filter(Boolean));
  const intersection = new Set([...tokens1].filter((x) => tokens2.has(x)));
  const union = new Set([...tokens1, ...tokens2]);
  const jaccard = union.size > 0 ? intersection.size / union.size : 0;

  // Levenshtein similarity
  const maxLen = Math.max(s1.length, s2.length);
  const distance = levenshteinDistance(s1, s2);
  const levSim = 1 - distance / maxLen;

  return Math.max(jaccard * 0.9, levSim);
}

export interface MatchResult {
  isExactMatch: boolean;
  matchedPackage: ConfiguredPackage | null;
  suggestedPackage: ConfiguredPackage | null;
  similarityScore: number;
  matchType: 'exact_name' | 'exact_alias' | 'mapped_header' | 'suggested' | 'none';
}

export function findPackageMatch(
  excelHeader: string,
  configuredPackages: ConfiguredPackage[]
): MatchResult {
  const normHeader = normalizeText(String(excelHeader || ''));
  if (!normHeader || !Array.isArray(configuredPackages)) {
    return {
      isExactMatch: false,
      matchedPackage: null,
      suggestedPackage: null,
      similarityScore: 0,
      matchType: 'none',
    };
  }

  // 1. Check exact matches in mappedHeaders, name, or alias
  for (const pkg of configuredPackages) {
    if (!pkg || !pkg.name) continue;
    if (pkg.mappedHeaders && pkg.mappedHeaders.some((h) => normalizeText(h) === normHeader)) {
      return {
        isExactMatch: true,
        matchedPackage: pkg,
        suggestedPackage: null,
        similarityScore: 1.0,
        matchType: 'mapped_header',
      };
    }
    if (normalizeText(pkg.name) === normHeader) {
      return {
        isExactMatch: true,
        matchedPackage: pkg,
        suggestedPackage: null,
        similarityScore: 1.0,
        matchType: 'exact_name',
      };
    }
    if (pkg.alias && normalizeText(pkg.alias) === normHeader) {
      return {
        isExactMatch: true,
        matchedPackage: pkg,
        suggestedPackage: null,
        similarityScore: 1.0,
        matchType: 'exact_alias',
      };
    }
  }

  // 2. Check fuzzy similarity for suggestions
  let bestPkg: ConfiguredPackage | null = null;
  let bestScore = 0;

  for (const pkg of configuredPackages) {
    if (!pkg || !pkg.name) continue;
    // Score against name
    const nameScore = calculateSimilarity(excelHeader, pkg.name);
    // Score against alias
    const aliasScore = pkg.alias ? calculateSimilarity(excelHeader, pkg.alias) : 0;
    // Score against existing mapped headers
    let headerScore = 0;
    if (pkg.mappedHeaders) {
      for (const h of pkg.mappedHeaders) {
        const s = calculateSimilarity(excelHeader, h);
        if (s > headerScore) headerScore = s;
      }
    }

    const maxScore = Math.max(nameScore, aliasScore, headerScore);
    if (maxScore > bestScore) {
      bestScore = maxScore;
      bestPkg = pkg;
    }
  }

  // If score is high enough (>= 0.60), return as suggestion
  if (bestPkg && bestScore >= 0.60) {
    return {
      isExactMatch: false,
      matchedPackage: null,
      suggestedPackage: bestPkg,
      similarityScore: bestScore,
      matchType: 'suggested',
    };
  }

  return {
    isExactMatch: false,
    matchedPackage: null,
    suggestedPackage: null,
    similarityScore: 0,
    matchType: 'none',
  };
}
