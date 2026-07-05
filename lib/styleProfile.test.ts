import { describe, it, expect } from 'vitest';
import { deriveStyleTraits } from './styleProfile';

describe('Style Profile Analyzer', () => {
  it('should derive writing traits from standard LinkedIn posts', () => {
    const samples = [
      'I built a new product today. It took me 3 hours! I am excited.',
      'You should never give up. Your goals are closer than you think.',
      'We love systems. They make us efficient. Our operations are solid.',
    ];

    const traits = deriveStyleTraits(samples);

    // Sentence count: 3 + 2 + 3 = 8
    // Word count: 14 + 12 + 11 = 37
    // Average sentence length: 37 / 8 = 4.625 words
    expect(traits.avgSentenceLength).toBeCloseTo(4.625, 2);

    // First person pronouns: I (2 times), me (1 time), We (1 time), us (1 time), Our (1 time) -> 6
    // Second person pronouns: You (1 time), Your (1 time), you (1 time) -> 3
    // First person ratio: 6 / (6 + 3) = 66.67%
    expect(traits.firstPersonRatio).toBeCloseTo(0.6667, 4);

    // No emojis -> frequency = 0
    expect(traits.emojiFrequency).toBe(0);
  });

  it('should correctly count emojis and calculate frequency', () => {
    const samples = [
      '🚀 Launch day is here! I am thrilled. 🎉',
      'Double check your inputs. 💡 Success is in details.',
      'Here is the result. 📈 We scaled up!',
    ];

    const traits = deriveStyleTraits(samples);

    // Emojis: 🚀, 🎉, 💡, 📈 -> 4 emojis total
    // Sentences: 3 + 2 + 2 = 7 sentences
    // Emoji frequency: 4 / 7 = 0.5714 per sentence
    expect(traits.emojiFrequency).toBeCloseTo(0.5714, 2);
  });

  it('should classify line break rhythm correctly', () => {
    const doubleBreakSample = 'Paragraph 1\n\nParagraph 2\n\nParagraph 3';
    const traits = deriveStyleTraits([doubleBreakSample, doubleBreakSample, doubleBreakSample]);
    
    expect(traits.lineBreakRhythm).toBe('Spaced paragraphs with double line breaks');
  });
});
