import { describe, it, expect } from 'vitest';
import { buildReshareMessages, verifyAdvocacySpecificity, calculateJaccardSimilarity, extractAllowedNumbersAndScale, checkFabricatedNumbersAndScale } from './advocacy';

describe('Advocacy Heuristics Engine', () => {
  it('should compile correct system prompts and user prompts based on advocate profile', () => {
    const basePost = 'We launched Compose today, a new BYOK LinkedIn studio.';
    
    // 1. Developer focus check
    const advocateDev = {
      name: 'Sarah',
      persona: 'Software Engineer',
      voice: 'punchy' as const,
      storyPrompt: 'I spent 3 nights writing the OAuth token flow.'
    };
    const messagesDev = buildReshareMessages(basePost, advocateDev);
    expect(messagesDev).toHaveLength(4);
    expect(messagesDev[0].content).toContain('As a Developer/Engineer, focus on technical implementation');
    expect(messagesDev[0].content).toContain('Writing Voice Style: punchy');

    // 2. Founder focus check
    const advocateFounder = {
      name: 'Michael',
      persona: 'Founder/CEO',
      voice: 'contrarian' as const,
      storyPrompt: 'I spent 3 years preparing for this launch.'
    };
    const messagesFounder = buildReshareMessages(basePost, advocateFounder);
    expect(messagesFounder[0].content).toContain('As a Founder/CEO, focus on the strategic vision');
    expect(messagesFounder[0].content).toContain('Writing Voice Style: contrarian');

    // 3. Sales focus check
    const advocateSales = {
      name: 'Elena',
      persona: 'Sales/Customer Support',
      voice: 'warm' as const,
      storyPrompt: 'Customers love the clean BYOK architecture.'
    };
    const messagesSales = buildReshareMessages(basePost, advocateSales);
    expect(messagesSales[0].content).toContain('As a Sales/Customer Success lead, focus on customer value');
    expect(messagesSales[0].content).toContain('Writing Voice Style: warm');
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

  it('should extract allowed numbers and check for fabricated scale or numbers', () => {
    const basePost = 'We saved 12 hours of manual testing with 3 new automated scripts.';
    const storyPrompt = 'Our customer had 42 different integration points.';

    const allowed = extractAllowedNumbersAndScale(basePost, storyPrompt);
    expect(allowed).toContain('12');
    expect(allowed).toContain('3');
    expect(allowed).toContain('42');

    // 1. Pass cases
    const goodVariant = 'We used 3 scripts to handle 42 integrations and saved 12 hours.';
    const resGood = checkFabricatedNumbersAndScale(goodVariant, allowed);
    expect(resGood.passes).toBe(true);

    // 2. Fail cases (invented number 100)
    const badVariantNum = 'We processed 100 integration items.';
    const resBadNum = checkFabricatedNumbersAndScale(badVariantNum, allowed);
    expect(resBadNum.passes).toBe(false);
    expect(resBadNum.fabricatedTerms).toContain('100');

    // 3. Fail cases (invented scale term "thousands")
    const badVariantScale = 'Thousands of users love the 3 automated scripts.';
    const resBadScale = checkFabricatedNumbersAndScale(badVariantScale, allowed);
    expect(resBadScale.passes).toBe(false);
    expect(resBadScale.fabricatedTerms).toContain('thousand');
  });
});
