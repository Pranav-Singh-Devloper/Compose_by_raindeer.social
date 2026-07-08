export interface Template {
  id: string;
  name: string;
  description: string;
  slots: string[];
  system: string;
  fewshot: { input: string; output: string }[];
  goal: string;
  inputType: string;
  recommendedHookFamily: string;
  matchedCtaType: string;
  lengthTarget: string;
  guardrailNote: string;
}

export interface DerivedStyleTraits {
  avgSentenceLength: number;
  emojiFrequency: number;
  lineBreakRhythm: string;
  firstPersonRatio: number;
}

export interface StyleProfile {
  posts: string[];
  derived: DerivedStyleTraits;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface IntakeVariables {
  persona: string;
  niche: string;
  audience: string;
  geography: string;
  language: string;
  primaryMetric: 'reach' | 'followers' | 'DMs' | 'comments';
  inputMode: 'topic' | 'story' | 'ideate';
  voice: 'contrarian' | 'warm' | 'data' | 'punchy';
  format: 'text' | 'carousel' | 'video' | 'surprise-me';
}

/**
 * Auto-selects the best template based on user intake variables.
 */
export function selectTemplate(variables: IntakeVariables, templates: Template[]): Template {
  const isStory = variables.inputMode === 'story';
  const targetGoal = variables.primaryMetric;

  // Filter templates matching inputType
  let candidates = templates.filter(t => t.inputType === (isStory ? 'story' : 'topic'));
  if (candidates.length === 0) {
    candidates = templates;
  }

  // Find goal matches
  if (targetGoal === 'comments') {
    const match = candidates.find(t => t.id === 'contrarian' || t.id === 'observation-question');
    if (match) return match;
  } else if (targetGoal === 'DMs') {
    const match = candidates.find(t => t.id === 'before-after-case-study');
    if (match) return match;
  } else if (targetGoal === 'reach' || targetGoal === 'followers') {
    const match = candidates.find(t => t.id === 'how-to' || t.id === 'story-lesson');
    if (match) return match;
  }

  return candidates[0] || templates[0];
}

export function normalizeTools(text: string): string {
  let normalized = text;
  const mappings: Record<string, string> = {
    '\\blangraph\\b': 'LangGraph',
    '\\blangchain\\b': 'LangChain',
    '\\bnextjs\\b': 'Next.js',
    '\\btailwind\\b': 'Tailwind CSS',
    '\\btypescript\\b': 'TypeScript',
    '\\bjavascript\\b': 'JavaScript',
    '\\bpostgres\\b': 'PostgreSQL'
  };
  for (const [pattern, replacement] of Object.entries(mappings)) {
    normalized = normalized.replace(new RegExp(pattern, 'gi'), replacement);
  }
  return normalized;
}

/**
 * Compiles user inputs, optional style profile, and research context into ChatMessages.
 */
export function buildMessages(
  template: Template,
  slotValues: Record<string, string>,
  styleProfile?: StyleProfile | null,
  research?: string | null,
  variables?: IntakeVariables | null
): ChatMessage[] {
  // 1. Build the system prompt with strategy variables at the very top
  let systemContent = '';
  
  if (variables) {
    systemContent += `[STRATEGIC PROFILE]\n`;
    systemContent += `- Persona: ${variables.persona}\n`;
    systemContent += `- Niche/Industry: ${variables.niche}\n`;
    systemContent += `- Target Audience: ${variables.audience}\n`;
    systemContent += `- Geography/Timezone Anchor: ${variables.geography}\n`;
    systemContent += `- Language: ${variables.language}\n`;
    systemContent += `- Primary Metric Goal: ${variables.primaryMetric}\n`;
    systemContent += `- Writing Voice Style: ${variables.voice}\n`;
    systemContent += `- Output Format: ${variables.format}\n\n`;

    // Voice-specific directions
    systemContent += `[VOICE STYLE RULES]\n`;
    if (variables.voice === 'contrarian') {
      systemContent += `Adopt a bold, counter-consensus perspective that challenges common industry assumptions. Write with conviction and support your take with logical, defensible arguments.\n\n`;
    } else if (variables.voice === 'warm') {
      systemContent += `Write with warmth, empathy, and relatable human tone. Focus on community, growth, and support.\n\n`;
    } else if (variables.voice === 'data') {
      systemContent += `Write with analytical focus. Rely heavily on concrete numbers, percentages, statistics, and logical derivations.\n\n`;
    } else if (variables.voice === 'punchy') {
      systemContent += `Write in short, sharp sentences with high impact. Minimize filler and transition words to maintain speed.\n\n`;
    }
  }

  // Inject strict non-fabrication constraint
  systemContent += `[CRITICAL TRUTH GUARDRAIL]\n`;
  systemContent += `Do NOT fabricate or invent any specific details, results, tools, achievements, numbers, or anecdotes that are not explicitly provided in the user's inputs. If the user's inputs are thin, write a simple post focusing ONLY on the provided facts. Never hallucinate achievements or outcomes. Do not invent project names, domains, or results (e.g. do not invent game level generation details or image/text/music models if they were not in the story).\n\n`;

  systemContent += `[TEMPLATE INSTRUCTIONS]\n`;
  systemContent += template.system;

  // Append style profile traits if present
  if (styleProfile?.derived) {
    const traits = styleProfile.derived;
    systemContent += `\n\n[STYLE PROFILE GUIDELINES]\n`;
    systemContent += `- Target average sentence length: ${traits.avgSentenceLength.toFixed(1)} words.\n`;
    systemContent += `- Emoji usage frequency: ${(traits.emojiFrequency * 100).toFixed(1)}% of sentences.\n`;
    systemContent += `- Tone rhythm: ${traits.lineBreakRhythm}.\n`;
    systemContent += `- First person pronoun usage: ${(traits.firstPersonRatio * 100).toFixed(1)}%.\n`;
    systemContent += `Emulate the sentence length, line break rhythm, and tone described in the style profile above. Do not diverge from these formatting styles.`;
  }

  // Append research context instructions if present
  if (research) {
    systemContent += `\n\n[RESEARCH CONTEXT]\n${research}\n\n`;
    systemContent += `Integrate the above research facts into the post. When using facts, cite the sources naturally in text (e.g. "According to TechCrunch..." or "a recent report by Gartner indicates..."). Do NOT use markdown links, only plain text citations.`;
  }

  // Force output structure rules
  systemContent += `\n\n[CRITICAL OUTPUT FORMAT]\n`;
  systemContent += `You MUST output your response in this exact JSON format. Do not add any text before or after the JSON block:\n`;
  systemContent += `{\n`;
  systemContent += `  "hooks": [\n`;
  systemContent += `    { "family": "<Hook Family 1>", "text": "<hook text>" },\n`;
  systemContent += `    { "family": "<Hook Family 2>", "text": "<hook text>" },\n`;
  systemContent += `    { "family": "<Hook Family 3>", "text": "<hook text>" }\n`;
  systemContent += `  ],\n`;
  systemContent += `  "body": "<body text matching the skeletal rhythm, double spacing between paragraphs, and length targets>",\n`;
  systemContent += `  "cta": "<one signal-hierarchy CTA matched to goal. No vague 'Thoughts?', no engagement bait. Place exactly ONE CTA sentence/phrase. Do NOT write any transition sentences or list lessons.>",\n`;
  systemContent += `  "hashtags": ["#tag1", "#tag2", "#tag3"]\n`;
  systemContent += `}`;

  // 4. Build user input string by interpolating and normalizing slot values
  const userLines = template.slots.map((slot) => {
    const humanName = slot.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const rawVal = slotValues[slot] || '';
    const val = normalizeTools(rawVal);
    return `${humanName}: ${val}`;
  });
  const userContent = userLines.join('\n');

  // 5. Construct full messages array with few-shot exemplars
  const messages: ChatMessage[] = [
    { role: 'system', content: systemContent },
  ];

  // Append few-shot examples
  for (const shot of template.fewshot) {
    messages.push({ role: 'user', content: shot.input });
    messages.push({ role: 'assistant', content: shot.output });
  }

  // Append final user prompt
  messages.push({ role: 'user', content: userContent });

  return messages;
}

export interface GeneratedPackage {
  hooks: { family: string; text: string }[];
  body: string;
  cta: string;
  hashtags: string[];
  isValid: boolean;
}

/**
 * Normalizes common hashtag spelling mistakes
 */
export function normalizeHashtag(tag: string): string {
  const lowercase = tag.toLowerCase();
  
  // Mapping for common spelling mistakes in tech hashtags
  const corrections: Record<string, string> = {
    '#suportautomation': '#supportautomation',
    '#suport': '#support',
    '#markting': '#marketing',
    '#framermotion': '#motion',
    '#langraph': '#LangGraph',
    '#langchain': '#LangChain',
    '#nextjs': '#NextJS'
  };

  if (corrections[lowercase]) {
    return corrections[lowercase];
  }

  return tag;
}

/**
 * Parses the structured output back into hook candidates, body, and CTA.
 */
export function parseGeneratedPost(rawText: string): GeneratedPackage {
  const hooks: { family: string; text: string }[] = [];
  let body = '';
  let cta = '';
  const hashtags: string[] = [];
  let parsedJsonSuccessfully = false;

  let cleanRaw = rawText.trim();
  
  // Extract JSON block between first '{' and last '}'
  const firstBrace = cleanRaw.indexOf('{');
  const lastBrace = cleanRaw.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanRaw = cleanRaw.substring(firstBrace, lastBrace + 1);
  } else if (cleanRaw.startsWith('```')) {
    // Strip markdown fences fallback
    cleanRaw = cleanRaw.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  }

  const stripDelimiters = (txt: string) => {
    return txt
      .replace(/---HOOKS---/gi, '')
      .replace(/---BODY---/gi, '')
      .replace(/---CTA---/gi, '')
      .replace(/---HASHTAGS---/gi, '')
      .trim();
  };

  // 1. Try strict JSON parse first
  try {
    const parsed = JSON.parse(cleanRaw);
    if (parsed && typeof parsed === 'object') {
      const rawHooks = Array.isArray(parsed.hooks) ? parsed.hooks : [];
      for (const h of rawHooks) {
        if (h && typeof h === 'object' && h.family && h.text) {
          hooks.push({
            family: stripDelimiters(String(h.family)),
            text: stripDelimiters(String(h.text))
          });
        }
      }

      body = stripDelimiters(String(parsed.body || ''));
      cta = stripDelimiters(String(parsed.cta || ''));

      const rawTags = Array.isArray(parsed.hashtags) ? parsed.hashtags : [];
      for (const t of rawTags) {
        let tag = stripDelimiters(String(t));
        if (tag) {
          if (!tag.startsWith('#')) tag = '#' + tag;
          const normalized = normalizeHashtag(tag);
          if (!hashtags.includes(normalized)) {
            hashtags.push(normalized);
          }
        }
      }

      if (hooks.length > 0 && body) {
        parsedJsonSuccessfully = true;
      }
    }
  } catch (e) {
    // Fail silently, fall back to text delimiters
  }

  // 2. If JSON parse failed, run delimiter regex extraction
  if (!parsedJsonSuccessfully) {
    // Reset lists
    hooks.length = 0;
    hashtags.length = 0;

    // Clean brackets around delimiters if present (e.g. [---HOOKS---])
    const cleanRawDelimited = cleanRaw.replace(/\[\s*(---HOOKS---|---BODY---|---CTA---|---HASHTAGS---)\s*\]/gi, '$1');

    const hooksMatch = cleanRawDelimited.match(/---HOOKS---([\s\S]*?)(?:---BODY---|---CTA---|---HASHTAGS---|$)/i);
    if (hooksMatch) {
      const hooksBlock = stripDelimiters(hooksMatch[1]);
      const hookLines = hooksBlock.split('\n');
      for (const line of hookLines) {
        const match = line.match(/^\[(.*?)\]:\s*(.*)/i);
        if (match) {
          hooks.push({
            family: stripDelimiters(match[1]),
            text: stripDelimiters(match[2])
          });
        }
      }
    }

    const bodyMatch = cleanRawDelimited.match(/---BODY---([\s\S]*?)(?:---CTA---|---HASHTAGS---|$)/i);
    if (bodyMatch) {
      body = stripDelimiters(bodyMatch[1]);
    }

    const ctaMatch = cleanRawDelimited.match(/---CTA---([\s\S]*?)(?:---HASHTAGS---|$)/i);
    if (ctaMatch) {
      cta = stripDelimiters(ctaMatch[1]);
    }

    const hashtagsMatch = cleanRawDelimited.match(/---HASHTAGS---([\s\S]*?)$/i);
    if (hashtagsMatch) {
      const tagsBlock = stripDelimiters(hashtagsMatch[1]);
      const tags = tagsBlock.match(/#\w+/g);
      if (tags) {
        for (const t of tags) {
          const normalized = normalizeHashtag(t);
          if (!hashtags.includes(normalized)) {
            hashtags.push(normalized);
          }
        }
      }
    }
  }

  // 3. Evaluate validity
  let isValid = (hooks.length === 3 && body.trim().length > 0 && cta.trim().length > 0);

  if (isValid) {
    for (const h of hooks) {
      const familyLower = h.family.toLowerCase();
      if (familyLower === 'default' || familyLower === '') {
        isValid = false;
        break;
      }
      if (body.includes(h.text)) {
        isValid = false;
        break;
      }
    }
  }

  // Fallback to unstructured parsing if everything failed
  if (hooks.length === 0 || body.length === 0) {
    const lines = cleanRaw.split('\n').map(l => stripDelimiters(l)).filter(l => l.length > 0);
    hooks.length = 0;
    hooks.push({ family: 'Default', text: lines[0] || '' });
    body = lines.slice(1).join('\n\n');
    isValid = false; // Flag as invalid structure since delimiters were completely missing
  }

  return { hooks, body, cta, hashtags, isValid };
}
