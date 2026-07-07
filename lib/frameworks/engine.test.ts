import { describe, it, expect } from 'vitest';
import { buildMessages, Template, selectTemplate, parseGeneratedPost, normalizeTools } from './engine';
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
    ],
    goal: 'saves',
    inputType: 'topic',
    recommendedHookFamily: 'curiosity',
    matchedCtaType: 'save-focused',
    lengthTarget: '1000-2000 characters',
    guardrailNote: 'Keep it clean.'
  };

  it('should validate all six templates in templates.json have valid schemas', () => {
    expect(Array.isArray(templatesData)).toBe(true);
    expect(templatesData.length).toBe(6);

    const requiredKeys = [
      'id', 'name', 'description', 'slots', 'system', 'fewshot',
      'goal', 'inputType', 'recommendedHookFamily', 'matchedCtaType',
      'lengthTarget', 'guardrailNote'
    ];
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

  it('should auto-select the best template based on intake variables', () => {
    const templates = templatesData as Template[];
    
    // Comments goal with topic input
    const match1 = selectTemplate({
      persona: 'Founder',
      niche: 'Tech',
      audience: 'Buyers',
      geography: 'US',
      language: 'English',
      primaryMetric: 'comments',
      inputMode: 'topic',
      voice: 'contrarian',
      format: 'text'
    }, templates);
    expect(match1.id).toBe('contrarian');

    // DMs goal
    const match2 = selectTemplate({
      persona: 'Sales',
      niche: 'B2B',
      audience: 'Buyers',
      geography: 'EU',
      language: 'English',
      primaryMetric: 'DMs',
      inputMode: 'story',
      voice: 'punchy',
      format: 'text'
    }, templates);
    expect(match2.id).toBe('before-after-case-study');
  });

  it('should parse structured generated posts correctly', () => {
    const rawPost = `
---HOOKS---
[Curiosity]: Wonder why?
[Contrarian]: Don't do this.
[Data]: 99% did this.
---BODY---
This is the post body.
It has two lines.
---CTA---
Save this post!
---HASHTAGS---
#tag1 #tag2
`;
    const parsed = parseGeneratedPost(rawPost);
    expect(parsed.hooks).toHaveLength(3);
    expect(parsed.hooks[0].family).toBe('Curiosity');
    expect(parsed.hooks[0].text).toBe('Wonder why?');
    expect(parsed.body).toContain('This is the post body.');
    expect(parsed.cta).toBe('Save this post!');
    expect(parsed.hashtags).toEqual(['#tag1', '#tag2']);
  });

  it('should be robust to formatting variance and strip all internal delimiters unconditionally', () => {
    const rawPostWithSquareBracketsAndDuplicates = `
[---HOOKS---]
[Curiosity]: Curiosity got me.
[Contrarian]: Most think AI is just a tool.
[Data]: The numbers are in.
---BODY---
This is the body text.
---CTA---
What is the biggest application?
---HASHTAGS---
#AgenticAI #LangGraph
What's the biggest potential application of agentic AI in 5 years?
#AgenticAI #LangGraph
`;
    const parsed = parseGeneratedPost(rawPostWithSquareBracketsAndDuplicates);
    expect(parsed.hooks).toHaveLength(3);
    expect(parsed.hooks[0].text).not.toContain('---HOOKS---');
    expect(parsed.body).not.toContain('---BODY---');
    expect(parsed.cta).not.toContain('---CTA---');
    expect(parsed.cta).not.toContain('---HASHTAGS---');
    expect(parsed.hashtags).toEqual(['#AgenticAI', '#LangGraph']);
  });

  it('should verify normalizeTools does not match substrings of word boundaries', () => {
    const rawInput = "ECMAScript is not JavaScript, but it defines scripting languages. langraph should be replaced, but slangraph should not.";
    const normalized = normalizeTools(rawInput);
    
    expect(normalized).toContain('LangGraph');
    expect(normalized).toContain('slangraph'); // should not match boundary
    expect(normalized).toContain('ECMAScript'); // should not match typescript/javascript boundary
    expect(normalized).toContain('JavaScript');
  });

  it('should verify templates vary their recommended hook families and system prompts request them', () => {
    const templates = templatesData as Template[];
    const storyTemplate = templates.find(t => t.id === 'story-lesson')!;
    const contrarianTemplate = templates.find(t => t.id === 'contrarian')!;

    expect(storyTemplate.recommendedHookFamily).toBe('pain-point-confession');
    expect(storyTemplate.system).toContain('[Pain-Point-Confession]');

    expect(contrarianTemplate.recommendedHookFamily).toBe('contrarian');
    expect(contrarianTemplate.system).toContain('[Contrarian]');
  });

  it('should track isValid flag correctly based on parsed structure', () => {
    const rawCleanJson = JSON.stringify({
      hooks: [
        { family: 'Vulnerable', text: 'Vulnerable hook text' },
        { family: 'Curiosity', text: 'Curiosity hook text' },
        { family: 'Data', text: 'Data hook text' }
      ],
      body: 'Clean body text.',
      cta: 'Do something.',
      hashtags: ['#cool', '#great']
    });

    const parsedClean = parseGeneratedPost(rawCleanJson);
    expect(parsedClean.isValid).toBe(true);

    const parsedGarbage = parseGeneratedPost("This is raw text without any dividers or JSON structure whatsoever.");
    expect(parsedGarbage.isValid).toBe(false);

    // Default hook family fallback -> invalid
    const rawDefaultFamily = JSON.stringify({
      hooks: [{ family: 'Default', text: 'Some hook' }],
      body: 'Clean body',
      cta: 'CTA',
      hashtags: []
    });
    expect(parseGeneratedPost(rawDefaultFamily).isValid).toBe(false);

    // Fewer than 3 hooks -> invalid
    const rawFewerHooks = JSON.stringify({
      hooks: [
        { family: 'Curiosity', text: 'Hook 1' },
        { family: 'Contrarian', text: 'Hook 2' }
      ],
      body: 'Clean body',
      cta: 'CTA',
      hashtags: []
    });
    expect(parseGeneratedPost(rawFewerHooks).isValid).toBe(false);

    // Hook text leaks inside body -> invalid
    const rawHookLeak = JSON.stringify({
      hooks: [
        { family: 'Curiosity', text: 'Hook 1 leak' },
        { family: 'Contrarian', text: 'Hook 2' },
        { family: 'Data', text: 'Hook 3' }
      ],
      body: 'Clean body Hook 1 leak text here.',
      cta: 'CTA',
      hashtags: []
    });
    expect(parseGeneratedPost(rawHookLeak).isValid).toBe(false);
  });
});
