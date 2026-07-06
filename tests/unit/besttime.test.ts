import { describe, it, expect } from 'vitest';
import { suggest } from '../../lib/schedule/besttime';

describe('Best-Time Suggestions Heuristic Engine', () => {
  it('should suggest 3 future times spaced apart sorted chronologically', () => {
    const now = new Date('2026-07-06T12:00:00Z'); // Monday 12pm UTC
    const suggestions = suggest('Asia/Kolkata', 'default', now);

    expect(suggestions.length).toBe(3);
    
    // Chronological order sorting check
    expect(suggestions[0].datetime.getTime()).toBeLessThan(suggestions[1].datetime.getTime());
    expect(suggestions[1].datetime.getTime()).toBeLessThan(suggestions[2].datetime.getTime());

    // Spacing check: suggestions are at least 18 hours apart
    const diff1 = Math.abs(suggestions[1].datetime.getTime() - suggestions[0].datetime.getTime());
    const diff2 = Math.abs(suggestions[2].datetime.getTime() - suggestions[1].datetime.getTime());
    expect(diff1).toBeGreaterThanOrEqual(18 * 60 * 60 * 1000);
    expect(diff2).toBeGreaterThanOrEqual(18 * 60 * 60 * 1000);

    // Make sure they are all in the future
    suggestions.forEach((s) => {
      expect(s.datetime.getTime()).toBeGreaterThan(now.getTime());
      expect(s.reason).toBeTruthy();
    });
  });

  it('should suggest different peaks for personal-story vs default', () => {
    const now = new Date('2026-07-06T12:00:00Z');
    const defaultSugs = suggest('America/New_York', 'default', now);
    const storySugs = suggest('America/New_York', 'personal-story', now);

    expect(defaultSugs).not.toEqual(storySugs);
  });

  it('should handle Asia/Kolkata (+5:30) timezone offset properly', () => {
    const now = new Date('2026-07-06T03:30:00Z'); // Mon 9:00 AM IST
    const suggestions = suggest('Asia/Kolkata', 'default', now);
    
    // Check that we got top peak scores
    expect(suggestions.length).toBe(3);
    // Suggestion reasons should render weekday peak morning slots
    expect(suggestions[0].reason).toMatch(/Mon|Tue/);
  });

  it('should successfully cross a Daylight Savings Time (DST) spring forward boundary', () => {
    // America/New_York Spring Forward in 2026 was Sunday, March 8 at 2:00 AM (clocks skipped to 3:00 AM)
    const now = new Date('2026-03-07T12:00:00Z'); // Sat March 7
    const suggestions = suggest('America/New_York', 'default', now);

    expect(suggestions.length).toBe(3);
    suggestions.forEach((s) => {
      // All suggested datetimes must be valid dates and in the future
      expect(s.datetime.getTime()).toBeGreaterThan(now.getTime());
    });
  });
});
