import { describe, it, expect } from 'vitest';
import { measureFold } from './measure';

describe('Preview Measurer (SSR Fallback Mode)', () => {
  it('should return no truncation for short texts', () => {
    const text = 'Short text';
    const result = measureFold(text, 'desktop');
    expect(result.truncated).toBe(false);
    expect(result.foldIndex).toBe(text.length);
  });

  it('should return truncation for texts longer than heuristic limit', () => {
    const text = 'a'.repeat(300);
    const result = measureFold(text, 'desktop');
    expect(result.truncated).toBe(true);
    expect(result.foldIndex).toBe(210); // charLimitHeuristic for desktop
  });
});
