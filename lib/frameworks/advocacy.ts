import { ChatMessage } from './engine';
import { hasConcreteSpecifics, getSpecificityQuestion } from './antiAI';

export interface AdvocateInput {
  name: string;
  persona: string; // Founder/CEO, Developer/Engineer, Sales/Marketing/Customer Success, etc.
  voice: 'contrarian' | 'warm' | 'data' | 'punchy';
  storyPrompt?: string;
}

export function buildReshareMessages(
  basePost: string,
  advocate: AdvocateInput
): ChatMessage[] {
  let systemPrompt = '';
  
  systemPrompt += `[STRATEGIC PROFILE]\n`;
  systemPrompt += `- Advocate Name: ${advocate.name}\n`;
  systemPrompt += `- Persona/Role: ${advocate.persona}\n`;
  systemPrompt += `- Writing Voice Style: ${advocate.voice}\n\n`;

  // Dynamic Focus Rules based on Persona Role
  systemPrompt += `[PERSONA FOCUS RULES]\n`;
  const roleLower = advocate.persona.toLowerCase();
  if (roleLower.includes('founder') || roleLower.includes('ceo') || roleLower.includes('executive') || roleLower.includes('leader')) {
    systemPrompt += `As a Founder/CEO, focus on the strategic vision, industry-wide impact, and long-term positioning. Share why this matters for the business and the wider sector. Do not sound argumentative unless explicitly requested.\n\n`;
  } else if (roleLower.includes('developer') || roleLower.includes('engineer') || roleLower.includes('technical') || roleLower.includes('product manager')) {
    systemPrompt += `As a Developer/Engineer, focus on technical implementation, code design, architectural choices, solving hard engineering challenges, and how it works under the hood. Avoid high-level corporate speak.\n\n`;
  } else if (roleLower.includes('sales') || roleLower.includes('marketing') || roleLower.includes('customer') || roleLower.includes('success') || roleLower.includes('support')) {
    systemPrompt += `As a Sales/Customer Success lead, focus on customer value, user feedback, direct benefits, ROI, concrete customer stories, and real-world outcomes. Highlight how this makes the users' lives easier.\n\n`;
  } else {
    systemPrompt += `Focus on your specific role's perspective, providing a unique angle on the update that differs from the brand's high-level messaging.\n\n`;
  }

  // Voice style rules
  systemPrompt += `[VOICE STYLE RULES]\n`;
  if (advocate.voice === 'contrarian') {
    systemPrompt += `Adopt a bold, counter-consensus perspective that challenges common industry assumptions. Write with conviction and support your take with logical, defensible arguments.\n\n`;
  } else if (advocate.voice === 'warm') {
    systemPrompt += `Write with warmth, empathy, and relatable human tone. Focus on community, growth, and support.\n\n`;
  } else if (advocate.voice === 'data') {
    systemPrompt += `Write with analytical focus. Rely heavily on concrete numbers, percentages, statistics, and logical derivations.\n\n`;
  } else if (advocate.voice === 'punchy') {
    systemPrompt += `Write in short, sharp sentences with high impact. Minimize filler and transition words to maintain speed.\n\n`;
  }

  // Non-fabrication guardrail
  systemPrompt += `[CRITICAL TRUTH GUARDRAIL]\n`;
  systemPrompt += `Do NOT fabricate or invent any specific details, results, tools, achievements, numbers, or anecdotes that are not explicitly provided in the user's inputs (the base post and the optional employee story prompt). If the story prompt or base post is thin, write a simple reshare post focusing ONLY on the provided facts. Never hallucinate achievements or outcomes. Do not invent project names, domains, or results.\n\n`;

  // Output formatting rules (same JSON structure as 5a)
  systemPrompt += `[CRITICAL OUTPUT FORMAT]\n`;
  systemPrompt += `You MUST output your response in this exact JSON format. Do not add any text before or after the JSON block:\n`;
  systemPrompt += `{\n`;
  systemPrompt += `  "hooks": [\n`;
  systemPrompt += `    { "family": "<Hook Family 1>", "text": "<hook text>" },\n`;
  systemPrompt += `    { "family": "<Hook Family 2>", "text": "<hook text>" },\n`;
  systemPrompt += `    { "family": "<Hook Family 3>", "text": "<hook text>" }\n`;
  systemPrompt += `  ],\n`;
  systemPrompt += `  "body": "<body text matching the advocate's unique focus/perspective, double spacing between paragraphs, and length of ~800-1500 characters>",\n`;
  systemPrompt += `  "cta": "<one signal-hierarchy CTA matched to goal. No vague 'Thoughts?', no engagement bait. Place exactly ONE CTA sentence/phrase. Do NOT write any transition sentences.>",\n`;
  systemPrompt += `  "hashtags": ["#tag1", "#tag2", "#tag3"]\n`;
  systemPrompt += `}`;

  // User input prompt
  let userPrompt = '';
  userPrompt += `Base Post/Company Announcement:\n"""\n${basePost}\n"""\n\n`;
  if (advocate.storyPrompt) {
    userPrompt += `Employee's Story Prompt/Context:\n"""\n${advocate.storyPrompt}\n"""\n\n`;
  }
  userPrompt += `Write a completely distinct reshare variant in the first person ("I") based on your persona focus and voice style rules. Do not copy paragraphs or sentences from the base post.`;

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];
}

export function verifyAdvocacySpecificity(
  storyPrompt: string,
  niche?: string
): { hasSpecifics: boolean; nudgeQuestion: string | null } {
  const hasSpecifics = hasConcreteSpecifics(storyPrompt);
  const nudgeQuestion = hasSpecifics ? null : getSpecificityQuestion(storyPrompt, niche);
  return { hasSpecifics, nudgeQuestion };
}

/**
 * Calculates Jaccard similarity between two texts based on word tokens.
 */
export function calculateJaccardSimilarity(textA: string, textB: string): number {
  const getTokens = (txt: string) => {
    return new Set(
      txt
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(Boolean)
    );
  };
  const setA = getTokens(textA);
  const setB = getTokens(textB);
  if (setA.size === 0 && setB.size === 0) return 1.0;
  
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  
  return intersection.size / union.size;
}
