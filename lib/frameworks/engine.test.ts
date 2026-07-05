import { describe, it, expect } from 'vitest';
import { buildMessages, Template } from './engine';
import templatesData from './templates.json';

describe('Framework Compiler Engine', () => {
  const mockTemplate: Template = {
    id: 'test-template',
    name: 'Test Template',
    description: 'A mock template for unit testing',
    slots: ['topic', 'tone_style'],
    system: 'You are a test writer.',
    fewshot: [
      { input: 'Topic: Apples\nTone Style: Funny', output: 'An apple a day makes you code all day.' }
    ]
  };

  it('should validate all six templates in templates.json have valid schemas', () => {
    expect(Array.isArray(templatesData)).toBe(true);
    expect(templatesData.length).toBe(6);

    const requiredKeys = ['id', 'name', 'description', 'slots', 'system', 'fewshot'];
    for (const t of templatesData) {
      for (const key of requiredKeys) {
        expect(t).toHaveProperty(key);
      }
      expect(Array.isArray((t as Template).slots)).toBe(true);
      expect(Array.isArray((t as Template).fewshot)).toBe(true);
      expect(typeof (t as Template).system).toBe('string');
    }
  });

  it('should build basic message structure with user input interpolated', () => {
    const slots = { topic: 'Autonomous AI agents', tone_style: 'Excited' };
    const messages = buildMessages(mockTemplate, slots);

    // Should have 1 system message, 2 fewshot messages, and 1 final user message
    expect(messages.length).toBe(4);
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toContain('You are a test writer.');

    expect(messages[1].role).toBe('user');
    expect(messages[2].role).toBe('assistant');

    expect(messages[3].role).toBe('user');
    expect(messages[3].content).toBe('Topic: Autonomous AI agents\nTone Style: Excited');
  });

  it('should inject optional style profile guidelines', () => {
    const slots = { topic: 'Coding', tone_style: 'Simple' };
    const styleProfile = {
      posts: [],
      derived: {
        avgSentenceLength: 12.4,
        emojiFrequency: 0.15,
        lineBreakRhythm: 'High double breaks',
        firstPersonRatio: 0.35,
      }
    };

    const messages = buildMessages(mockTemplate, slots, styleProfile);
    const systemPrompt = messages[0].content;

    expect(systemPrompt).toContain('[STYLE PROFILE GUIDELINES]');
    expect(systemPrompt).toContain('Target average sentence length: 12.4 words.');
    expect(systemPrompt).toContain('Emoji usage frequency: 15.0%');
    expect(systemPrompt).toContain('Tone rhythm: High double breaks');
  });

  it('should inject research context with natural source attribution instructions', () => {
    const slots = { topic: 'Venture Capital', tone_style: 'Analytical' };
    const research = 'According to PitchBook, global VC funding fell 30% last quarter.';

    const messages = buildMessages(mockTemplate, slots, null, research);
    const systemPrompt = messages[0].content;

    expect(systemPrompt).toContain('[RESEARCH CONTEXT]');
    expect(systemPrompt).toContain('PitchBook');
    expect(systemPrompt).toContain('cite the sources naturally');
    expect(systemPrompt).toContain('Do NOT use markdown links');
  });
});
