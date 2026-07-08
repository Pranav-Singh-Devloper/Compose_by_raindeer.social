import { describe, it, expect } from 'vitest';
import { suggest } from '../../lib/schedule/besttime';

describe('Best-Time Suggestions Heuristic Engine', () => {
  it('should suggest 3 future times spaced apart sorted chronologically + 1 alternative', () => {
    const now = new Date('2026-07-06T12:00:00Z'); // Monday 12pm UTC
    const result = suggest('Asia/Kolkata', now, { geography: 'india', format: 'text' });

    expect(result.primary.length).toBe(3);
    expect(result.alternative).toBeDefined();

    const suggestions = result.primary;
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

  it('should suggest different peaks for carousel vs text format', () => {
    const now = new Date('2026-07-06T12:00:00Z');
    const carouselRes = suggest('America/New_York', now, { geography: 'us', format: 'carousel' });
    const textRes = suggest('America/New_York', now, { geography: 'us', format: 'text' });

    expect(carouselRes.primary).not.toEqual(textRes.primary);
  });

  it('should handle Asia/Kolkata (+5:30) timezone offset properly', () => {
    const now = new Date('2026-07-06T03:30:00Z'); // Mon 9:00 AM IST
    const result = suggest('Asia/Kolkata', now, { geography: 'india', format: 'text' });
    
    expect(result.primary.length).toBe(3);
    expect(result.primary[0].reason).toMatch(/Mon|Tue/);
    expect(result.primary[0].reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('IST') || r.includes('GMT+5:30')));
  });

  it('should successfully cross a Daylight Savings Time (DST) spring forward boundary', () => {
    // America/New_York Spring Forward in 2026 was Sunday, March 8 at 2:00 AM (clocks skipped to 3:00 AM)
    const now = new Date('2026-03-07T12:00:00Z'); // Sat March 7
    const result = suggest('America/New_York', now, { geography: 'us', format: 'text' });

    expect(result.primary.length).toBe(3);
    result.primary.forEach((s) => {
      expect(s.datetime.getTime()).toBeGreaterThan(now.getTime());
    });
  });

  it('should assert mathematically correct timezone conversions under DST transition', () => {
    // EST = UTC-5. EDT = UTC-4 (Starts Sunday, March 8, 2026 at 2:00 AM local)
    // 8:00 AM local ET on March 3 (EST) must equal 13:00 UTC (1:00 PM UTC).
    // 8:00 AM local ET on March 10 (EDT) must equal 12:00 UTC (12:00 PM UTC).

    const tueMorningEst = new Date('2026-03-03T13:00:00Z'); // 8:00 AM EST
    const tueMorningEdt = new Date('2026-03-10T12:00:00Z'); // 8:00 AM EDT

    const resultEst = suggest('America/New_York', new Date('2026-03-03T00:00:00Z'), {
      geography: 'us',
      format: 'text',
    });

    const resultEdt = suggest('America/New_York', new Date('2026-03-10T00:00:00Z'), {
      geography: 'us',
      format: 'text',
    });

    // Check that Tuesday March 3 candidate slot has 8:00 AM local EST
    const estSug = resultEst.primary.find(
      (s) => Math.abs(s.datetime.getTime() - tueMorningEst.getTime()) < 10 * 60 * 1000
    );
    expect(estSug).toBeDefined();
    expect(estSug!.reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('EST') || r.includes('GMT-5')));

    // Check that Tuesday March 10 candidate slot has 8:00 AM local EDT
    const edtSug = resultEdt.primary.find(
      (s) => Math.abs(s.datetime.getTime() - tueMorningEdt.getTime()) < 10 * 60 * 1000
    );
    expect(edtSug).toBeDefined();
    expect(edtSug!.reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('EDT') || r.includes('GMT-4')));
  });

  it('should anchor suggestions to target audience geography instead of user local session timezone', () => {
    // User is based in US (America/New_York), but audience is in India (Asia/Kolkata)
    // Suggested times must match India peaks (e.g. 9:00 AM IST) which translates to UTC evening
    const now = new Date('2026-07-06T12:00:00Z'); // 12pm UTC (5:30 PM IST)
    const result = suggest('America/New_York', now, { geography: 'india', format: 'text' });

    expect(result.targetTz).toBe('Asia/Kolkata');
    expect(result.isFallback).toBe(false);

    expect(result.primary[0].reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('IST') || r.includes('GMT+5:30')));
    expect(result.primary[0].reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('9:00 AM') || r.includes('9:30 AM') || r.includes('9:00') || r.includes('9:30')));
  });

  it('should use straddle logic for Global geography targeting CET and ET waking hours', () => {
    const now = new Date('2026-07-06T12:00:00Z');
    const result = suggest('America/New_York', now, { geography: 'global', format: 'text' });

    expect(result.targetTz).toBe('Europe/Paris');
    
    // Global straddle peak is Tue/Thu/Wed at 4:00 PM CET (which is 10:00 AM ET)
    const straddleSug = result.primary.find(s => s.reason.includes('global timezone straddle'));
    expect(straddleSug).toBeDefined();
    expect(straddleSug?.reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('CEST') || r.includes('GMT+2')));
  });
});
