import { describe, it, expect } from 'vitest';
import { validateHook, parseHooks } from './hooks';

describe('Hooks validation and parser', () => {
  it('should validate hook character length correctly', () => {
    const validHook = 'This is a short, punchy hook under 210 characters.';
    const longHook = 'a'.repeat(211);
    
    expect(validateHook(validHook).isValid).toBe(true);
    expect(validateHook(longHook).isValid).toBe(false);
    expect(validateHook(longHook).reason).toContain('exceeds 210 character limit');
  });

  it('should flag throat-clearing openers', () => {
    const badHook = 'Today I want to talk about how we optimized our onboarding flow.';
    const check = validateHook(badHook);
    expect(check.isValid).toBe(false);
    expect(check.reason).toContain('forbidden throat-clearing');
  });

  it('should parse hooks in the correct format', () => {
    const rawOutput = `
---HOOKS---
[Curiosity]: Nobody told me this when I started. It cost me 18 months.
[Contrarian]: Stop writing longer posts. Here is what won in my data.
[Data]: 73% of my inbound came from comments.
---BODY---
This is the body.
---CTA---
This is the CTA.
---HASHTAGS---
#tag
`;
    const parsed = parseHooks(rawOutput);
    expect(parsed).toHaveLength(3);
    expect(parsed[0].family).toBe('Curiosity');
    expect(parsed[0].text).toBe('Nobody told me this when I started. It cost me 18 months.');
    expect(parsed[1].family).toBe('Contrarian');
    expect(parsed[2].family).toBe('Data');
  });

  it('should fallback to default family if format is simple list', () => {
    const rawOutput = `
---HOOKS---
1. First hook text here.
2. Second hook text here.
---BODY---
body
`;
    const parsed = parseHooks(rawOutput);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].family).toBe('Default');
    expect(parsed[0].text).toBe('First hook text here.');
  });
});
