export interface Suggestion {
  datetime: Date;
  score: number;
  reason: string;
}

export interface TimingResult {
  primary: Suggestion[];
  alternative: Suggestion;
  targetTz: string;
  isFallback: boolean;
}

// Map geography presets to timezones
const GEOGRAPHY_MAP: Record<string, string> = {
  us: 'America/New_York',
  uk: 'Europe/London',
  eu: 'Europe/Paris',
  india: 'Asia/Kolkata',
  apac: 'Asia/Singapore',
  latam: 'America/Sao_Paulo',
  australia: 'Australia/Sydney',
  'middle east': 'Asia/Dubai',
  global: 'Europe/Paris', // Straddle anchor timezone
};

/**
 * Resolves the target timezone from geography input.
 * Supports presets, direct IANA timezones, and falls back to user local timezone.
 */
export function resolveTargetTz(geography: string | undefined | null, userTz: string): { tz: string; isFallback: boolean } {
  if (!geography) {
    return { tz: userTz, isFallback: true };
  }

  const normalized = geography.trim().toLowerCase();

  // If normalized input looks like a valid IANA timezone (e.g., contains /)
  if (normalized.includes('/')) {
    try {
      Intl.DateTimeFormat('en-US', { timeZone: geography });
      return { tz: geography, isFallback: false };
    } catch {
      // Ignore and proceed
    }
  }

  const presetTz = GEOGRAPHY_MAP[normalized];
  if (presetTz) {
    return { tz: presetTz, isFallback: false };
  }

  // Fallback try for generic custom string
  try {
    Intl.DateTimeFormat('en-US', { timeZone: geography });
    return { tz: geography, isFallback: false };
  } catch {
    return { tz: userTz, isFallback: true };
  }
}

/**
 * Helper to get date components and timezone name in a target timezone.
 */
function getTzParts(date: Date, tz: string) {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
      timeZoneName: 'short',
    });
    const parts = formatter.formatToParts(date);
    const wVal = parts.find((p) => p.type === 'weekday')?.value || 'Sun';
    const hVal = parts.find((p) => p.type === 'hour')?.value || '0';
    const mVal = parts.find((p) => p.type === 'minute')?.value || '0';
    const tzVal = parts.find((p) => p.type === 'timeZoneName')?.value || '';

    const weekdaysMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let weekdayIdx = weekdaysMap.indexOf(wVal);
    if (weekdayIdx === -1) weekdayIdx = 0;

    let hour = parseInt(hVal, 10);
    if (hour === 24) hour = 0;

    return {
      weekdayIdx,
      hour,
      minute: parseInt(mVal, 10),
      weekdayStr: wVal,
      tzName: tzVal,
    };
  } catch {
    // Fallback to UTC components
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return {
      weekdayIdx: date.getUTCDay(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      weekdayStr: weekdays[date.getUTCDay()],
      tzName: 'UTC',
    };
  }
}

/**
 * Suggests top 3 scheduled publication times + 1 A/B alternative.
 * Uses a layered heuristic model with geography, format, and industry parameters.
 */
export function suggest(
  userTz: string,
  now: Date,
  options: { geography?: string; format?: string; niche?: string } = {}
): TimingResult {
  const { geography, format, niche } = options;
  const { tz: targetTz, isFallback } = resolveTargetTz(geography, userTz);

  const candidates: Suggestion[] = [];
  const minFuture = new Date(now.getTime() + 5 * 60 * 1000); // At least 5 minutes in future

  // Align candidate checking to start of hours in UTC to prevent host timezone offset drift
  const startHour = new Date(now.getTime());
  startHour.setUTCMinutes(0, 0, 0);

  // Evaluate candidate hours for the next 7 days (168 slots)
  for (let i = 1; i <= 168; i++) {
    const candidateTime = new Date(startHour.getTime() + i * 60 * 60 * 1000);
    if (candidateTime < minFuture) continue;

    const { weekdayIdx, hour, minute, tzName } = getTzParts(candidateTime, targetTz);

    // Layer 1 & 2: Base Day and Hour Scoring in Target Timezone
    let score = 0;

    // Day Scoring (Tue-Thu strongest, Wed best)
    if (weekdayIdx === 3) score += 10; // Wed
    else if (weekdayIdx === 2 || weekdayIdx === 4) score += 9; // Tue, Thu
    else if (weekdayIdx === 1 || weekdayIdx === 5) score += 7; // Mon, Fri
    else score += 3; // Sat, Sun (weekends weak)

    // Hour Scoring based on Local Workday Peak / alternative slots
    const isGlobal = geography?.trim().toLowerCase() === 'global';
    
    if (isGlobal) {
      if ((weekdayIdx === 2 || weekdayIdx === 3 || weekdayIdx === 4) && hour === 16) {
        // Straddle: Tuesday/Thursday/Wednesday at 4:00 PM CET (10:00 AM ET / 3:00 PM GMT)
        score += 20;
      } else if (hour >= 12 && hour <= 14) {
        score += 5; // Midday
      } else if (hour >= 18 && hour <= 19) {
        score += 5; // Evening
      } else {
        score += 1;
      }
    } else {
      // Standard workday-start peak hour calculations
      const geoLower = geography?.trim().toLowerCase();
      if (geoLower === 'us' || geoLower === 'uk' || geoLower === 'latam' || geoLower === 'middle east') {
        if (hour === 8) score += 10; // Beat-the-crowd 8 AM peak
        else if (hour === 9) score += 8;
        else if (hour === 7) score += 6;
      } else if (geoLower === 'eu') {
        if (hour === 7) score += 10; // Beat-the-crowd 7 AM peak
        else if (hour === 8) score += 8;
        else if (hour === 6) score += 6;
      } else if (geoLower === 'india' || geoLower === 'apac' || geoLower === 'australia') {
        if (hour === 9) score += 10; // Beat-the-crowd 9 AM peak
        else if (hour === 10) score += 8;
        else if (hour === 8) score += 6;
      } else {
        // Fallback or custom timezone: standard 9-11 AM workday morning peak
        if (hour >= 9 && hour <= 11) score += 10;
        else if (hour === 8) score += 6;
      }

      // Mid-day, evenings, and nights
      if (hour >= 12 && hour <= 14) score += 6; // Midday lunch
      else if (hour >= 18 && hour <= 19) score += 7; // Evening Catch-up
      else if (hour >= 15 && hour <= 17) score += 4; // Mid-afternoon
      else if (hour >= 20 || hour <= 5) score += 1; // Nighttime
    }

    // Layer 3: Format Modifiers
    const fmt = format?.trim().toLowerCase();
    if (fmt === 'carousel') {
      if (hour >= 12 && hour <= 14) score += 8; // Midday swipe
      else if (hour >= 16 && hour <= 18) score += 8; // End of workday swipe
      else if (hour < 8) score -= 10; // Penalize early morning swiping
    } else if (fmt === 'video') {
      if (hour >= 12 && hour <= 14) score += 8; // Lunch scroll
      else if (hour >= 17 && hour <= 19) score += 8; // Evening scroll
      else if (hour < 8) score -= 10; // Penalize early morning videos
    } else if (fmt === 'text') {
      if (hour >= 7 && hour <= 9) score += 8; // Text performs best early morning
    }

    // Layer 4: Industry presets
    const nch = niche?.trim().toLowerCase();
    if (nch === 'finance') {
      if (hour >= 7 && hour <= 9) score += 3; // Earlier start (market open)
    } else if (nch === 'consulting' || nch === 'professional services') {
      if ((weekdayIdx >= 2 && weekdayIdx <= 4) && (hour >= 8 && hour <= 10)) {
        score += 3; // Tue-Thu mid-morning
      }
    } else if (nch === 'government') {
      if ((weekdayIdx >= 1 && weekdayIdx <= 5) && (hour >= 10 && hour <= 15)) {
        score += 5; // Weekday midday hours only
      } else {
        score -= 20; // Heavy penalty on weekends & evenings
      }
    } else if (nch === 'education') {
      if ((hour >= 11 && hour <= 13) || (hour >= 15 && hour <= 16)) {
        score += 3; // Class breaks / lunch
      }
    } else if (nch === 'retail') {
      if (weekdayIdx === 3 || weekdayIdx === 4) {
        score += 3; // Mid-week boost
      } else if (weekdayIdx === 1) {
        score -= 2; // Penalize Monday planning days
      }
    }

    // Assemble human-readable reason
    let reason = '';
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayStr = dayNames[weekdayIdx];
    const hour12 = hour % 12 || 12;
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedTime = `${hour12}:${String(minute).padStart(2, '0')} ${ampm} ${tzName}`;

    if (isGlobal && (weekdayIdx === 2 || weekdayIdx === 3 || weekdayIdx === 4) && hour === 16) {
      reason = `${dayStr} ${formattedTime} — global timezone straddle (10:00 AM ET / 3:00 PM GMT) for your global audience`;
    } else if (fmt === 'carousel' && ((hour >= 12 && hour <= 14) || (hour >= 16 && hour <= 18))) {
      reason = `${dayStr} ${formattedTime} — optimized swipe window for Carousel format`;
    } else if (fmt === 'video' && ((hour >= 12 && hour <= 14) || (hour >= 17 && hour <= 19))) {
      reason = `${dayStr} ${formattedTime} — optimized dwell window for vertical Video format`;
    } else if (nch === 'finance' && hour >= 7 && hour <= 9) {
      reason = `${dayStr} ${formattedTime} — early morning market-open peak for finance professionals`;
    } else if (nch === 'government' && hour >= 10 && hour <= 15) {
      reason = `${dayStr} ${formattedTime} — secure weekday daytime window for government professionals`;
    } else if (hour >= 18 && hour <= 19) {
      reason = `${dayStr} ${formattedTime} — evening wind-down Catch-up window`;
    } else if (hour === 7 || hour === 8 || hour === 9) {
      reason = `${dayStr} ${formattedTime} — weekday morning beat-the-crowd window`;
    } else {
      reason = `${dayStr} ${formattedTime} — active business audience engagement window`;
    }

    candidates.push({
      datetime: candidateTime,
      score,
      reason,
    });
  }

  // Sort candidates by score descending, then by time ascending
  candidates.sort((a, b) => b.score - a.score || a.datetime.getTime() - b.datetime.getTime());

  // Greedily pick top 3 primary suggestions spaced at least 18 hours apart
  const primary: Suggestion[] = [];
  for (const c of candidates) {
    const isSpaced = primary.every(
      (s) => Math.abs(s.datetime.getTime() - c.datetime.getTime()) >= 18 * 60 * 60 * 1000
    );
    if (isSpaced) {
      primary.push(c);
      if (primary.length === 3) break;
    }
  }

  // Fallback for primary if we couldn't get 3 spaced ones
  if (primary.length < 3) {
    for (const c of candidates) {
      if (!primary.includes(c)) {
        primary.push(c);
        if (primary.length === 3) break;
      }
    }
  }

  // Pick exactly 1 A/B Alternative Suggestion
  // The alternative suggestion must be spaced at least 18 hours apart from all primary suggestions
  // and represent a different day part (e.g. if primary suggestions are mostly morning <12pm, alternative is afternoon/evening >=12pm)
  const averagePrimaryHour = primary.reduce((sum, s) => {
    const parts = getTzParts(s.datetime, targetTz);
    return sum + parts.hour;
  }, 0) / primary.length;

  const primaryIsMostlyMorning = averagePrimaryHour < 12;

  let alternative: Suggestion | null = null;
  for (const c of candidates) {
    // Spacing check
    const isSpaced = primary.every(
      (s) => Math.abs(s.datetime.getTime() - c.datetime.getTime()) >= 18 * 60 * 60 * 1000
    );
    if (!isSpaced) continue;

    // Check day part modifier
    const parts = getTzParts(c.datetime, targetTz);
    const isMorning = parts.hour < 12;

    if (primaryIsMostlyMorning !== isMorning) {
      alternative = c;
      break;
    }
  }

  // Fallback if no matching day-part alternative could be found
  if (!alternative) {
    for (const c of candidates) {
      const isSpaced = primary.every(
        (s) => Math.abs(s.datetime.getTime() - c.datetime.getTime()) >= 18 * 60 * 60 * 1000
      );
      if (isSpaced) {
        alternative = c;
        break;
      }
    }
  }

  // If still not found, just pick any candidate that is not in primary
  if (!alternative) {
    alternative = candidates.find((c) => !primary.includes(c)) || candidates[0];
  }

  // Append prefix to alternative reason
  alternative = {
    ...alternative,
    reason: `A/B Alternative: ${alternative.reason}`,
  };

  // Sort primary suggestions chronologically for display
  primary.sort((a, b) => a.datetime.getTime() - b.datetime.getTime());

  return {
    primary,
    alternative,
    targetTz,
    isFallback,
  };
}
