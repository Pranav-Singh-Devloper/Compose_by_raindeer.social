import { describe, it, expect } from 'vitest';
import { buildReshareMessages, verifyAdvocacySpecificity, calculateJaccardSimilarity } from './advocacy';

describe('Advocacy Heuristics Engine', () => {
  it('should compile correct system prompts and user prompts based on advocate profile', () => {
    const basePost = 'We launched Compose today, a new BYOK LinkedIn studio.';
    const advocate = {
      name: 'Sarah',
      persona: 'Software Engineer',
      voice: 'punchy' as const,
      storyPrompt: 'I spent 3 nights writing the OAuth token flow.'
    };

    const messages = buildReshareMessages(basePost, advocate);
    expect(messages).toHaveLength(2);

    const systemPrompt = messages[0].content;
    const userPrompt = messages[1].content;

    // Verify persona details
    expect(systemPrompt).toContain('Advocate Name: Sarah');
    expect(systemPrompt).toContain('Persona/Role: Software Engineer');
    expect(systemPrompt).toContain('Writing Voice Style: punchy');

    // Verify focus directions
    expect(systemPrompt).toContain('As a Developer/Engineer, focus on technical implementation');

    // Verify guardrails
    expect(systemPrompt).toContain('[CRITICAL TRUTH GUARDRAIL]');
    expect(systemPrompt).toContain('[CRITICAL OUTPUT FORMAT]');

    // Verify user prompt contains inputs
    expect(userPrompt).toContain(basePost);
    expect(userPrompt).toContain(advocate.storyPrompt);
  });

  it('should trigger specificity nudges on thin story prompts', () => {
    const thinPrompt = 'I wrote some code.';
    const resultThin = verifyAdvocacySpecificity(thinPrompt, 'Tech');
    expect(resultThin.hasSpecifics).toBe(false);
    expect(resultThin.nudgeQuestion).toBeDefined();

    const goodPrompt = 'I wrote 4 new custom widgets in Notion.';
    const resultGood = verifyAdvocacySpecificity(goodPrompt, 'Tech');
    expect(resultGood.hasSpecifics).toBe(true);
    expect(resultGood.nudgeQuestion).toBeNull();
  });

  it('should compute correct Jaccard similarity index', () => {
    const textA = 'hello world test';
    const textB = 'hello world';
    const sim = calculateJaccardSimilarity(textA, textB);
    // Intersection: {'hello', 'world'} (size 2)
    // Union: {'hello', 'world', 'test'} (size 3)
    // Sim: 2/3 = 0.666...
    expect(sim).toBeCloseTo(0.666, 2);

    const textC = 'completely different text here';
    const simDiff = calculateJaccardSimilarity(textA, textC);
    expect(simDiff).toBe(0.0);
  });
});
