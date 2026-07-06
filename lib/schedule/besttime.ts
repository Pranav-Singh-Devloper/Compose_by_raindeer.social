export interface Suggestion {
  datetime: Date;
  score: number;
  reason: string;
}

// TUNABLE CONFIG: Prior scores by content type, weekday, and hour
// weekday: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
// hour: 0 to 23
const BEST_TIME_PRIORS: Record<string, Record<number, Record<number, number>>> = {
  default: {
    // Weekdays
    1: { 9: 9, 10: 10, 11: 9, 12: 8, 13: 8, 17: 7, 18: 7 }, // Mon
    2: { 9: 10, 10: 10, 11: 9, 12: 8, 13: 8, 17: 7, 18: 7 }, // Tue (Peak)
    3: { 9: 10, 10: 10, 11: 9, 12: 8, 13: 8, 17: 7, 18: 7 }, // Wed (Peak)
    4: { 9: 10, 10: 10, 11: 9, 12: 8, 13: 8, 17: 7, 18: 7 }, // Thu (Peak)
    5: { 9: 8, 10: 8, 11: 8, 12: 7, 13: 7, 17: 5, 18: 5 }, // Fri
    // Weekends (lower priority)
    0: { 10: 3, 11: 3, 18: 4, 19: 4 }, // Sun
    6: { 10: 3, 11: 3, 18: 4, 19: 4 }, // Sat
  },
  'personal-story': {
    // Weekdays
    1: { 8: 6, 12: 7, 18: 8, 19: 9 },
    2: { 8: 6, 12: 7, 18: 8, 19: 9 },
    3: { 8: 6, 12: 7, 18: 8, 19: 9 },
    4: { 8: 6, 12: 7, 18: 8, 19: 9 },
    5: { 8: 6, 12: 7, 18: 7, 19: 8 },
    // Weekends (tolerates weekends and evenings better)
    0: { 10: 7, 11: 8, 17: 8, 18: 9, 19: 9 }, // Sun evening
    6: { 10: 8, 11: 8, 17: 8, 18: 8, 19: 8 }, // Sat morning
  },
};

/**
 * Suggests top 3 scheduled publication times in the user's local timezone.
 * Uses pure JS Intl.DateTimeFormat to avoid external timezone dependencies.
 */
export function suggest(tz: string, contentType: string, now: Date): Suggestion[] {
  const priors = BEST_TIME_PRIORS[contentType] || BEST_TIME_PRIORS.default;
  const candidates: Suggestion[] = [];
  const minFuture = new Date(now.getTime() + 5 * 60 * 1000); // at least 5 minutes in future

  // Evaluate candidate hours for the next 7 days (7 * 24 = 168 slots)
  // We align checking to start of hours
  const startHour = new Date(now.getTime());
  startHour.setMinutes(0, 0, 0);

  for (let i = 1; i <= 168; i++) {
    const candidateTime = new Date(startHour.getTime() + i * 60 * 60 * 1000);
    if (candidateTime < minFuture) continue;

    // Retrieve local weekday and hour in user's timezone using Intl
    let localWeekday: number;
    let localHour: number;
    let localMin: number;
    let weekdayStr = '';
    let timeStr = '';

    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        weekday: 'short', // 'Sun', 'Mon', etc.
        hour: 'numeric',
        minute: 'numeric',
        hour12: false,
      }).formatToParts(candidateTime);

      const wVal = parts.find((p) => p.type === 'weekday')?.value;
      const hVal = parts.find((p) => p.type === 'hour')?.value;
      const mVal = parts.find((p) => p.type === 'minute')?.value;

      const weekdaysMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      localWeekday = weekdaysMap.indexOf(wVal || 'Sun');
      if (localWeekday === -1) localWeekday = 0;

      localHour = parseInt(hVal || '0', 10);
      if (localHour === 24) localHour = 0; // map midnight 24 to 0

      localMin = parseInt(mVal || '0', 10);

      // Display format helper
      const hour12Val = localHour % 12 || 12;
      const ampm = localHour >= 12 ? 'PM' : 'AM';
      const minPadding = String(localMin).padStart(2, '0');
      
      weekdayStr = wVal || 'Sun';
      timeStr = `${hour12Val}:${minPadding} ${ampm}`;
    } catch {
      // Fallback to UTC if timezone parsing throws (e.g. invalid IANA timezone name)
      localWeekday = candidateTime.getUTCDay();
      localHour = candidateTime.getUTCHours();
      const hour12Val = localHour % 12 || 12;
      const ampm = localHour >= 12 ? 'PM' : 'AM';
      weekdayStr = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][localWeekday];
      timeStr = `${hour12Val}:00 ${ampm}`;
    }

    // Lookup score for (weekday, hour)
    const score = priors[localWeekday]?.[localHour] || 1;

    // Create readable reason
    let reason = '';
    if (score >= 9) {
      reason = `${weekdayStr} ${timeStr} — weekday morning peak for professional posts`;
    } else if (localHour >= 17 && localWeekday >= 1 && localWeekday <= 4) {
      reason = `${weekdayStr} ${timeStr} — mid-week evening relaxed catch-up hour`;
    } else if (contentType === 'personal-story' && (localWeekday === 0 || localWeekday === 6)) {
      reason = `${weekdayStr} ${timeStr} — weekend story morning/evening relaxed reading window`;
    } else {
      reason = `${weekdayStr} ${timeStr} — active audience engagement window`;
    }

    candidates.push({
      datetime: candidateTime,
      score,
      reason,
    });
  }

  // Sort candidates by score descending, then by time ascending
  candidates.sort((a, b) => b.score - a.score || a.datetime.getTime() - b.datetime.getTime());

  // Greedily pick top 3 suggestions that are spaced at least 18 hours apart
  const selected: Suggestion[] = [];
  for (const c of candidates) {
    const isSpaced = selected.every(
      (s) => Math.abs(s.datetime.getTime() - c.datetime.getTime()) >= 18 * 60 * 60 * 1000
    );
    if (isSpaced) {
      selected.push(c);
      if (selected.length === 3) break;
    }
  }

  // Fallback if we couldn't get 3 spaced ones (very unlikely with 168 candidate slots)
  if (selected.length < 3) {
    for (const c of candidates) {
      if (!selected.includes(c)) {
        selected.push(c);
        if (selected.length === 3) break;
      }
    }
  }

  // Return sorted by chronological order for UI display
  return selected.sort((a, b) => a.datetime.getTime() - b.datetime.getTime());
}
