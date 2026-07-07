import { describe, it, expect } from 'vitest';
import { buildMessages, normalizeTools } from '../../lib/frameworks/engine';
import { runAntiAISelfCheck, buildAntiAIRewritePrompt } from '../../lib/frameworks/antiAI';
import templatesData from '../../lib/frameworks/templates.json';
import { Template, IntakeVariables } from '../../lib/frameworks/engine';

describe('Engine End-to-End Integration & Wiring', () => {
  it('should normalize tool names in user inputs', () => {
    const rawInput = "I spent nights trying to learn langraph, then built a nextjs app.";
    const normalized = normalizeTools(rawInput);
    expect(normalized).toContain('LangGraph');
    expect(normalized).toContain('Next.js');
    expect(normalized).not.toContain('langraph');
    expect(normalized).not.toContain('nextjs');
  });

  it('should compile strategic profile variables and non-fabrication constraints into prompt', () => {
    const template = templatesData.find(t => t.id === 'story-lesson') as Template;
    const variables: IntakeVariables = {
      persona: 'Job-seeker',
      niche: 'Tech',
      audience: 'Peers',
      geography: 'India',
      language: 'English',
      primaryMetric: 'reach',
      inputMode: 'story',
      voice: 'contrarian',
      format: 'text'
    };

    const messages = buildMessages(
      template,
      { story: 'I learned langraph', key_lesson: 'agentic AI is the future' },
      null,
      null,
      variables
    );

    const systemPrompt = messages[0].content;
    
    // Voice directions check
    expect(systemPrompt).toContain('[STRATEGIC PROFILE]');
    expect(systemPrompt).toContain('Writing Voice Style: contrarian');
    expect(systemPrompt).toContain('Adopt a bold, counter-consensus perspective');
    
    // Fabrication guardrail check
    expect(systemPrompt).toContain('[CRITICAL TRUTH GUARDRAIL]');
    expect(systemPrompt).toContain('Do NOT fabricate or invent any specific details');

    // Single CTA constraint check
    expect(systemPrompt).toContain('[CRITICAL OUTPUT FORMAT]');
    expect(systemPrompt).toContain('Place exactly ONE CTA sentence/phrase');
  });

  it('should run anti-AI self-check, identify blocklist/burstiness/em-dash issues, and trigger rewrite', () => {
    const rawGeneratedPost = `
---HOOKS---
[Curiosity]: Wonder how I learned?
[Contrarian]: Don't believe everything you hear about agentic AI.
[Data]: 99% fail at this.
---BODY---
I decided to learn LangGraph today. I built some minor tools last night. I spent many hours on tutorials. I watched the video on YouTube. I realized agentic systems are the future. I delved deeper into this tool — it changes everything.
---CTA---
Here is what I learned: What is your take? Let's discuss.
---HASHTAGS---
#ai #tech
`;

    // 1. Run self check
    const checkResult = runAntiAISelfCheck(rawGeneratedPost);
    expect(checkResult.passes).toBe(false);
    
    // Should detect "delved" (from delve blocklist)
    expect(checkResult.issues.some(i => i.includes('delved'))).toBe(true);
    
    // Should detect connective em-dash
    expect(checkResult.issues.some(i => i.includes('em-dashes'))).toBe(true);

    // Should detect low burstiness
    expect(checkResult.issues.some(i => i.includes('burstiness'))).toBe(true);

    // 2. Build rewrite prompt
    const rewriteMessages = buildAntiAIRewritePrompt(rawGeneratedPost, checkResult.issues);
    const rewriteSystemPrompt = rewriteMessages[0].content;

    expect(rewriteSystemPrompt).toContain('failed our anti-AI checks');
    expect(rewriteSystemPrompt).toContain('Materially vary sentence lengths');
    expect(rewriteSystemPrompt).toContain('Replace all blocklisted AI words');
  });
});
