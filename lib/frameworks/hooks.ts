export interface HookCandidate {
  family: string;
  text: string;
}

export const THROAT_CLEARING_PATTERNS = [
  /i want to share/i,
  /today i will/i,
  /in this post/i,
  /today i want to/i,
  /let's talk about/i,
  /let me tell you/i
];

/**
 * Validates a hook candidate based on 2026 LinkedIn research constraints.
 */
export function validateHook(text: string): { isValid: boolean; reason?: string } {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { isValid: false, reason: 'Hook is empty' };
  }
  if (trimmed.length > 210) {
    return { isValid: false, reason: `Hook exceeds 210 character limit (${trimmed.length} chars)` };
  }
  for (const pattern of THROAT_CLEARING_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { isValid: false, reason: 'Hook contains forbidden throat-clearing phrases' };
    }
  }
  return { isValid: true };
}

/**
 * Parses hook candidates from LLM output block.
 * Looks for format:
 * ---HOOKS---
 * [Family]: Hook text
 */
export function parseHooks(rawText: string): HookCandidate[] {
  const candidates: HookCandidate[] = [];
  
  // Find the block between ---HOOKS--- and ---BODY---
  const hooksMatch = rawText.match(/---HOOKS---([\s\S]*?)---BODY---/i);
  const hooksSection = hooksMatch ? hooksMatch[1] : rawText;

  const lines = hooksSection.split('\n');
  for (const line of lines) {
    const match = line.match(/^\[(.*?)\]:\s*(.*)/);
    if (match) {
      candidates.push({
        family: match[1].trim(),
        text: match[2].trim()
      });
    }
  }

  // Fallback if parsing fails
  if (candidates.length === 0) {
    // Try lines that start with numbers
    for (const line of lines) {
      const match = line.match(/^\d+\.\s+(.*)/);
      if (match) {
        candidates.push({
          family: 'Default',
          text: match[1].trim()
        });
      }
    }
  }

  return candidates;
}
