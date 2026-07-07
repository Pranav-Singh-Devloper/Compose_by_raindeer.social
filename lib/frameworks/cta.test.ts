import { describe, it, expect } from 'vitest';
import { validateCTA, parseCTA } from './cta';

describe('CTA Validation and Parsing', () => {
  it('should accept valid, value-driven CTAs', () => {
    const validSave = 'Save this for your next weekly meeting to reference steps.';
    const validQuestion = 'What is the biggest bottleneck in your team sync meetings?';
    
    expect(validateCTA(validSave).isValid).toBe(true);
    expect(validateCTA(validQuestion).isValid).toBe(true);
  });

  it('should reject banned engagement-bait phrases', () => {
    const bad1 = 'Thoughts?';
    const bad2 = 'Please comment YES if you agree!';
    const bad3 = 'Follow for more tips on productivity.';
    const bad4 = 'Make sure to follow-for-follow!';
    
    expect(validateCTA(bad1).isValid).toBe(false);
    expect(validateCTA(bad2).isValid).toBe(false);
    expect(validateCTA(bad3).isValid).toBe(false);
    expect(validateCTA(bad4).isValid).toBe(false);
  });

  it('should fail if multiple or zero CTA markers are present', () => {
    const doubleCTA = `
---CTA---
First CTA
---CTA---
Second CTA
`;
    const noCTA = `
Just some body text.
`;
    expect(parseCTA(doubleCTA).isValid).toBe(false);
    expect(parseCTA(doubleCTA).reason).toContain('exactly one');
    
    expect(parseCTA(noCTA).isValid).toBe(false);
    expect(parseCTA(noCTA).reason).toContain('exactly one');
  });

  it('should parse valid CTA block correctly', () => {
    const post = `
---BODY---
My post body.
---CTA---
Save this post to use for your next campaign.
---HASHTAGS---
#marketing
`;
    const parsed = parseCTA(post);
    expect(parsed.isValid).toBe(true);
    expect(parsed.text).toBe('Save this post to use for your next campaign.');
  });
});
