import { describe, it, expect } from 'vitest';
import { hasConcreteSpecifics, runAntiAISelfCheck, calculateSentenceLengthStdDev, getSpecificityQuestion } from './antiAI';

describe('Anti-AI verification layer', () => {
  describe('Specificity check', () => {
    it('should identify specific inputs with digits or tools', () => {
      expect(hasConcreteSpecifics('I scaled our Postgres DB by 40% using Notion and Groq.')).toBe(true);
      expect(hasConcreteSpecifics('We launched a new product with Figma templates.')).toBe(true);
    });

    it('should identify vague inputs lacking metrics or proper nouns', () => {
      expect(hasConcreteSpecifics('i want to write a post about meetings')).toBe(false);
      expect(hasConcreteSpecifics('how to be productive and happy at work')).toBe(false);
    });

    it('should produce appropriate tailored questions', () => {
      expect(getSpecificityQuestion('how to hire engineers')).toContain('team');
      expect(getSpecificityQuestion('boosting sales')).toContain('revenue');
      expect(getSpecificityQuestion('learning a new coding tool')).toContain('tool');
      expect(getSpecificityQuestion('some general topic')).toContain('metric');
    });
  });

  describe('Sentence burstiness (Std Dev)', () => {
    it('should flag uniform sentence length', () => {
      const uniformText = `
---BODY---
This is a standard sentence. That is another sentence. Here is one more sentence. We like writing sentences.
`;
      const stdDev = calculateSentenceLengthStdDev(uniformText);
      expect(stdDev).toBeLessThan(3.5);
    });

    it('should pass highly varied sentence lengths', () => {
      const burstyText = `
---BODY---
I failed.
It was the single worst day of my entire career as a software architect leading teams.
We learned.
`;
      const stdDev = calculateSentenceLengthStdDev(burstyText);
      expect(stdDev).toBeGreaterThan(3.5);
    });
  });

  describe('Anti-AI Blocklist and em-dash checks', () => {
    it('should flag blocklisted words and em-dashes', () => {
      const badText = `
---BODY---
We should delve deep into the tapestry of software. We will leverage our skills — and harness the power.
`;
      const check = runAntiAISelfCheck(badText);
      expect(check.passes).toBe(false);
      expect(check.issues).toHaveLength(3); // uniform, blocklist, em-dash
      expect(check.cleanedText).toContain('explore deep');
      expect(check.cleanedText).toContain('use our skills');
    });
  });
});
