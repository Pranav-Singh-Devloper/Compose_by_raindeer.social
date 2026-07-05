import { z } from 'zod';

export const styleProfileSchema = z.object({
  samples: z
    .array(z.string().max(10000, 'Each sample must be under 10,000 characters'))
    .min(3, 'Please provide at least 3 samples')
    .max(5, 'Maximum of 5 samples allowed'),
});

export interface DerivedTraits {
  avgSentenceLength: number;
  emojiFrequency: number;
  lineBreakRhythm: string;
  firstPersonRatio: number;
}

/**
 * Helper to check if a character is an emoji.
 */
function countEmojis(text: string): number {
  const emojiRegex = /\p{Extended_Pictographic}/gu;
  const matches = text.match(emojiRegex);
  return matches ? matches.length : 0;
}

/**
 * Derives writing style traits from past posts.
 */
export function deriveStyleTraits(samples: string[]): DerivedTraits {
  let totalSentences = 0;
  let totalWords = 0;
  let totalEmojis = 0;
  let totalFirstPerson = 0;
  let totalSecondPerson = 0;
  let totalDoubleBreaks = 0;
  let totalSingleBreaks = 0;

  const firstPersonWords = new Set(['i', 'me', 'my', 'mine', 'myself', 'we', 'us', 'our', 'ours', 'ourselves']);
  const secondPersonWords = new Set(['you', 'your', 'yours', 'yourself', 'yourselves']);

  for (const sample of samples) {
    if (!sample.trim()) continue;

    // 1. Sentence splitting (rough heuristics)
    const sentences = sample.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
    totalSentences += sentences.length;

    // 2. Word splitting
    const words = sample.toLowerCase().split(/\s+/).filter(Boolean);
    totalWords += words.length;

    // 3. Emojis
    totalEmojis += countEmojis(sample);

    // 4. Pronouns
    for (const word of words) {
      // Strip punctuation from word for check
      const cleanWord = word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '');
      if (firstPersonWords.has(cleanWord)) {
        totalFirstPerson++;
      } else if (secondPersonWords.has(cleanWord)) {
        totalSecondPerson++;
      }
    }

    // 5. Line break rhythm
    const doubleBreaks = (sample.match(/\n\s*\n/g) || []).length;
    const singleBreaks = (sample.match(/\n/g) || []).length - (doubleBreaks * 2);
    
    totalDoubleBreaks += doubleBreaks;
    totalSingleBreaks += Math.max(0, singleBreaks);
  }

  // Fallbacks for empty inputs
  const avgSentenceLength = totalSentences > 0 ? totalWords / totalSentences : 15;
  const emojiFrequency = totalSentences > 0 ? totalEmojis / totalSentences : 0.1;
  
  const totalPronouns = totalFirstPerson + totalSecondPerson;
  const firstPersonRatio = totalPronouns > 0 ? totalFirstPerson / totalPronouns : 0.5;

  // Classify line break rhythm
  let lineBreakRhythm = 'Standard narrative structure';
  if (totalDoubleBreaks > totalSingleBreaks * 1.5) {
    lineBreakRhythm = 'Spaced paragraphs with double line breaks';
  } else if (totalSingleBreaks > totalDoubleBreaks * 1.5) {
    lineBreakRhythm = 'Tight text layout';
  } else if (totalDoubleBreaks === 0 && totalSingleBreaks === 0) {
    lineBreakRhythm = 'Single continuous paragraph';
  } else if (totalWords / (totalSingleBreaks + totalDoubleBreaks + 1) < 12) {
    lineBreakRhythm = 'Punchy one-liners with frequent breaks';
  }

  return {
    avgSentenceLength: Math.max(1, Math.min(100, avgSentenceLength)),
    emojiFrequency: Math.max(0, Math.min(10, emojiFrequency)),
    lineBreakRhythm,
    firstPersonRatio: Math.max(0, Math.min(1, firstPersonRatio)),
  };
}
