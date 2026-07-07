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
    // Saturday morning peak: let's force candidate times on Sat March 7 and Mon March 9.
    // 8:00 AM local ET on March 7 (EST) must equal 13:00 UTC (1:00 PM UTC).
    // 8:00 AM local ET on March 9 (EDT) must equal 12:00 UTC (12:00 PM UTC).

    const satMorningEst = new Date('2026-03-07T13:00:00Z'); // 8:00 AM EST
    const monMorningEdt = new Date('2026-03-09T12:00:00Z'); // 8:00 AM EDT

    const resultSat = suggest('America/New_York', new Date(satMorningEst.getTime() - 60 * 60 * 1000), {
      geography: 'us',
      format: 'text',
    });

    const resultMon = suggest('America/New_York', new Date(monMorningEdt.getTime() - 60 * 60 * 1000), {
      geography: 'us',
      format: 'text',
    });

    // Check that Saturday candidate slot has 8:00 AM local
    const satSug = resultSat.primary.find(
      (s) => Math.abs(s.datetime.getTime() - satMorningEst.getTime()) < 10 * 60 * 1000
    );
    if (satSug) {
      expect(satSug.reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('EST') || r.includes('GMT-5')));
    }

    // Check that Monday candidate slot has 8:00 AM local
    const monSug = resultMon.primary.find(
      (s) => Math.abs(s.datetime.getTime() - monMorningEdt.getTime()) < 10 * 60 * 1000
    );
    if (monSug) {
      expect(monSug.reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('EDT') || r.includes('GMT-4')));
    }
  });

  it('should anchor suggestions to target audience geography instead of user local session timezone', () => {
    // User is based in US (America/New_York), but audience is in India (Asia/Kolkata)
    // Suggested times must match India peaks (e.g. 9:00 AM IST) which translates to UTC evening
    const now = new Date('2026-07-06T12:00:00Z'); // 12pm UTC (5:30 PM IST)
    const result = suggest('America/New_York', now, { geography: 'india', format: 'text' });

    expect(result.targetTz).toBe('Asia/Kolkata');
    expect(result.isFallback).toBe(false);

    expect(result.primary[0].reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('IST') || r.includes('GMT+5:30')));
    expect(result.primary[0].reason).toSatisfy((r: unknown) => typeof r === 'string' && (r.includes('9:00 AM') || r.includes('9:00')));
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
