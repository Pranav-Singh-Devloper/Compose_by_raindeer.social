export const BANNED_CTA_PATTERNS = [
  /\bthoughts\?/i,
  /\bthoughts\s+below\?/i,
  /\bcomment\s+yes\b/i,
  /\blike\s+if\s+you\s+agree\b/i,
  /\bfollow\s+for\s+more\b/i,
  /\bfollow\s+for\s+updates\b/i,
  /\bfollow-for-follow\b/i
];

/**
 * Validates the CTA text extracted from a generated post.
 */
export function validateCTA(ctaText: string): { isValid: boolean; reason?: string } {
  const trimmed = ctaText.trim();
  if (trimmed.length === 0) {
    return { isValid: false, reason: 'CTA is empty' };
  }

  // Check for banned patterns
  for (const pattern of BANNED_CTA_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { isValid: false, reason: `CTA contains banned engagement bait or vague phrase matching ${pattern}` };
    }
  }

  return { isValid: true };
}

/**
 * Parses the CTA block from LLM output.
 * Verified to check that exactly one CTA tag exists.
 */
export function parseCTA(rawText: string): { text: string; isValid: boolean; reason?: string } {
  // Check count of CTA markers
  const ctaMarkers = rawText.match(/---CTA---/gi);
  if (!ctaMarkers || ctaMarkers.length !== 1) {
    return { text: '', isValid: false, reason: `Must contain exactly one ---CTA--- marker, found ${ctaMarkers?.length || 0}` };
  }

  const match = rawText.match(/---CTA---([\s\S]*?)(?:---HASHTAGS---|---BODY---|$)/i);
  if (!match) {
    return { text: '', isValid: false, reason: 'Could not extract CTA block content' };
  }

  const ctaText = match[1].trim();
  const validation = validateCTA(ctaText);
  
  return {
    text: ctaText,
    isValid: validation.isValid,
    reason: validation.reason
  };
}
