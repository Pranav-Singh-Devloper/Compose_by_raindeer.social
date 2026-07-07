import blocklistData from './blocklist.json';
import { ChatMessage } from './engine';

export interface AntiAICheckResult {
  passes: boolean;
  issues: string[];
  cleanedText: string;
}

/**
 * Heuristically checks if user input contains concrete specifics.
 * Used for the soft UI nudge, not as a hard gate.
 */
export function hasConcreteSpecifics(input: string): boolean {
  const trimmed = input.trim();
  if (trimmed.length === 0) return false;

  // 1. Check for numbers (digits representing metrics, percentages, sizes)
  const hasDigits = /\d+/.test(trimmed);

  // 2. Check for common tech tool names or capitalized tools
  const commonTools = ['notion', 'groq', 'tavily', 'linkedin', 'react', 'next.js', 'vercel', 'slack', 'excel', 'figma', 'zapier'];
  const hasTool = commonTools.some(tool => trimmed.toLowerCase().includes(tool));

  // 3. Look for proper nouns / CamelCase / capitalized words that are not starting a sentence
  // Split into sentences, then look at words inside sentences
  const sentences = trimmed.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  let properNounsCount = 0;
  for (const s of sentences) {
    const words = s.split(/\s+/).slice(1); // skip first word
    for (const w of words) {
      if (w.length > 1 && /^[A-Z][a-z]+/.test(w)) {
        properNounsCount++;
      }
    }
  }

  return hasDigits || hasTool || properNounsCount >= 2;
}

/**
 * Generates a context-aware question when input lacks specifics.
 */
export function getSpecificityQuestion(input: string, _niche?: string): string {
  const lower = input.toLowerCase();
  if (lower.includes('hire') || lower.includes('recruit') || lower.includes('team')) {
    return "What was the exact size of the team, the hiring timeframe, or the specific role you filled?";
  }
  if (lower.includes('revenue') || lower.includes('sales') || lower.includes('growth') || lower.includes('money')) {
    return "What was the exact revenue number, percentage increase, or duration of this growth?";
  }
  if (lower.includes('tool') || lower.includes('software') || lower.includes('system') || lower.includes('workflow')) {
    return "What specific tool name, integration, or custom step solved the bottleneck?";
  }
  return "What is one concrete metric, specific tool name, or exact moment of conflict we can highlight in this post?";
}

/**
 * Calculates the standard deviation of sentence lengths to detect low burstiness.
 */
export function calculateSentenceLengthStdDev(text: string): number {
  // Strip hooks, cta, hashtags markers to focus only on generated body content
  const cleanedText = text
    .replace(/---HOOKS---[\s\S]*?---BODY---/i, '')
    .replace(/---CTA---[\s\S]*/i, '')
    .trim();

  const sentences = cleanedText
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.split(/\s+/).filter(Boolean).length > 2);

  if (sentences.length < 2) return 10.0; // Too short to measure accurately, pass check

  const lengths = sentences.map(s => s.split(/\s+/).filter(Boolean).length);
  const mean = lengths.reduce((sum, val) => sum + val, 0) / lengths.length;
  const variance = lengths.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / lengths.length;
  
  return Math.sqrt(variance);
}

/**
 * Performs a post-hoc check for structural Tells (burstiness, blocklist words, em-dashes).
 */
export function runAntiAISelfCheck(text: string): AntiAICheckResult {
  const issues: string[] = [];
  const lowercaseText = text.toLowerCase();

  // 1. Check sentence burstiness (Standard Deviation threshold: 3.5)
  const stdDev = calculateSentenceLengthStdDev(text);
  if (stdDev < 3.5) {
    issues.push(`Low sentence-length burstiness (std dev: ${stdDev.toFixed(2)}). Writing style is too uniform.`);
  }

  // 2. Check for blocklisted words
  const foundWords: string[] = [];
  for (const word of blocklistData.blocklist) {
    // Avoid partial word matching (e.g. "navigate" matching in "navigates" is fine, but match word boundary)
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(lowercaseText)) {
      foundWords.push(word);
    }
  }
  if (foundWords.length > 0) {
    issues.push(`Contains blocklisted AI terms: ${foundWords.join(', ')}.`);
  }

  // 3. Check for em-dashes as connective habits (e.g. space-dash-space, or double dash)
  const hasConnectiveEmDashes = /\s+—\s+/.test(text) || /\s+--\s+/.test(text);
  if (hasConnectiveEmDashes) {
    issues.push('Contains em-dashes (—) used as connective habits instead of commas/periods.');
  }

  // Check for "It's not X, it's Y" structural telling
  const hasItsNotXPattern = /it's not (just )?.*,\s*it's\b/i.test(lowercaseText);
  if (hasItsNotXPattern) {
    issues.push("Contains overused AI structure pattern: 'It's not X, it's Y'.");
  }

  // Final cosmetic net (only replaces exact blocklist words in final safety net)
  let cleanedText = text;
  const replacements = blocklistData.replacements as Record<string, string>;
  for (const word of foundWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    if (replacements[word]) {
      cleanedText = cleanedText.replace(regex, replacements[word]);
    }
  }

  const passes = issues.length === 0;
  if (!passes) {
    console.log(`[ENGINE] Anti-AI self-check failed. Issues: ${JSON.stringify(issues)}. Triggering LLM rewrite/polish pass...`);
  } else {
    console.log(`[ENGINE] Anti-AI self-check passed successfully.`);
  }

  return {
    passes,
    issues,
    cleanedText
  };
}

/**
 * Builds the system messages for the second LLM pass to rewrite the draft.
 */
export function buildAntiAIRewritePrompt(draftText: string, issues: string[]): ChatMessage[] {
  const systemPrompt = `You are an expert LinkedIn editor. You are polishing a drafted post to make it sound completely human and pass LinkedIn's quality classification gate.
The draft has failed our anti-AI checks because of the following structural issues:
${issues.map(issue => `- ${issue}`).join('\n')}

Rewrite the post to fix these issues. Ensure you:
1. Materially vary sentence lengths (use some short, punchy 3-5 word sentences and some longer sentences to create natural burstiness).
2. Take a committed, direct point of view (no safe hedging, no "Ultimately," "At the end of the day," or corporate summary blocks).
3. Do NOT use any em-dashes (—) for connecting clauses; use commas, periods, or parentheses instead.
4. Replace all blocklisted AI words (delve, leverage, harness, unlock, navigate, tapestry, robust, seamless, elevate, gamechanger, supercharge) with simpler, more human verbs and descriptors.
5. Retain the exact same section markers (---HOOKS---, ---BODY---, ---CTA---, ---HASHTAGS---) and preserve the core structure and detail of the draft. Do NOT add any markdown formatting.`;

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Here is the current draft:\n\n${draftText}` }
  ];
}
