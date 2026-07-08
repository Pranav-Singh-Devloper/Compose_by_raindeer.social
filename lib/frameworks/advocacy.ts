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
  systemPrompt += `You MUST strictly adhere to the truth. Do NOT fabricate, invent, or exaggerate any details, achievements, numbers, user counts, scale-claims (e.g. do not say 'thousands of users', 'hundreds of companies'), project names, or results that are not explicitly provided in the user's inputs (the base post and the optional employee story prompt).\n`;
  systemPrompt += `- Do NOT escalate soft statements into hard factual claims (e.g. if the story prompt says 'my keys disappeared', do not claim 'other tools leaked keys').\n`;
  systemPrompt += `- Only state facts that are directly present in the Base Post or the Employee's Story Prompt.\n`;
  systemPrompt += `- If the input does not specify a number, do not include any number. If the input does not specify user count scale, do not mention scale. If you violate this, the output will be rejected.\n\n`;

  // Authentic Personal CTA rules
  systemPrompt += `[AUTHENTIC PERSONAL CTA RULES]\n`;
  systemPrompt += `The CTA must sound like a real person sharing something they are genuinely proud of, or asking a thoughtful question to invite industry conversation. Do NOT write ad copy, landing page pitches, or promotional slogans (e.g. avoid 'Join the revolution', 'Join the thousands of users', 'Get hands-on experience today'). Instead, use low-key, authentic personal sign-offs (e.g. 'What are you doing to secure your credentials?', 'I\\'m incredibly proud of how our team handled this challenge.', 'How is your team handling browser-side data security?').\n\n`;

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
  systemPrompt += `  "cta": "<one authentic personal CTA following the [AUTHENTIC PERSONAL CTA RULES] above. Place exactly ONE sentence/phrase. Do NOT write any transition sentences.>",\n`;
  systemPrompt += `  "hashtags": ["#tag1", "#tag2", "#tag3"]\n`;
  systemPrompt += `}`;

  // User input prompt
  let userPrompt = '';
  userPrompt += `Base Post/Company Announcement:\n"""\n${basePost}\n"""\n\n`;
  if (advocate.storyPrompt) {
    userPrompt += `Employee's Story Prompt/Context:\n"""\n${advocate.storyPrompt}\n"""\n\n`;
  }
  userPrompt += `Write a completely distinct reshare variant in the first person ("I") based on your persona focus and voice style rules. Do not copy paragraphs or sentences from the base post.`;

  // Few-shot exemplars to enforce JSON structure and escape newlines
  const exemplarUser = `Base Post/Company Announcement:
"""
We are excited to launch Compose, a client-side LinkedIn post editor. Traditional tools save your API keys on their servers. Compose stores your keys in your browser's IndexedDB and makes stateless API calls, so you maintain 100% control of your credentials.
"""

Employee's Story Prompt/Context:
"""
I spent two weeks configuring the WebCrypto client-side vault using AES-GCM.
"""

Write a completely distinct reshare variant in the first person ("I") based on your persona focus and voice style rules. Do not copy paragraphs or sentences from the base post.`;

  const exemplarAssistant = `{
  "hooks": [
    { "family": "Tech Hurdle", "text": "I spent two weeks wrestling with WebCrypto AES-GCM in the browser." },
    { "family": "Security Focus", "text": "Traditional tools store your keys on their servers. We don't." },
    { "family": "Product Launch", "text": "Why we built a client-side LinkedIn studio." }
  ],
  "body": "When we started building Compose, we had one rule: zero server-side storage of user credentials. Achieving that meant implementing all encryption directly in the client.\\n\\nI spent two weeks configuring the WebCrypto client-side vault using AES-GCM. It was a tedious setup, but it ensures your API keys are stored safely in IndexedDB, completely isolated.\\n\\nNo database syncing, no key leaks. Just stateless API calls from your own browser.",
  "cta": "What are you doing to secure your API credentials?",
  "hashtags": ["#WebCrypto", "#NextJS", "#DataSecurity"]
}`;

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: exemplarUser },
    { role: 'assistant', content: exemplarAssistant },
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

/**
 * Extracts allowed numbers and scale words from the base post and story prompt.
 */
export function extractAllowedNumbersAndScale(basePost: string, storyPrompt?: string): string[] {
  const text = basePost + ' ' + (storyPrompt || '');
  const numbers = text.match(/\b\d+\b/g) || [];
  const scaleWords = ['thousand', 'million', 'billion', 'hundred'];
  const allowed = [...numbers];
  const lowercase = text.toLowerCase();
  for (const word of scaleWords) {
    if (lowercase.includes(word)) {
      allowed.push(word);
    }
  }
  return allowed;
}

/**
 * Programmatically checks for typical LLM scale/number fabrications not present in the allowed list.
 */
export function checkFabricatedNumbersAndScale(
  text: string,
  allowedNumbers: string[] = []
): { passes: boolean; fabricatedTerms: string[] } {
  const lowercase = text.toLowerCase();
  const numbersInText = text.match(/\b\d+\b/g) || [];
  const fabricatedTerms: string[] = [];

  for (const num of numbersInText) {
    if (!allowedNumbers.includes(num)) {
      fabricatedTerms.push(num);
    }
  }

  const scaleWords = ['thousand', 'million', 'billion', 'hundred', 'revolutionize', 'revolution'];
  for (const word of scaleWords) {
    if (lowercase.includes(word)) {
      if (!allowedNumbers.some(allowed => allowed.toLowerCase().includes(word))) {
        fabricatedTerms.push(word);
      }
    }
  }

  return {
    passes: fabricatedTerms.length === 0,
    fabricatedTerms
  };
}
