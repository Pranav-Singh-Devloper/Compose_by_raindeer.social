export interface Template {
  id: string;
  name: string;
  description: string;
  slots: string[];
  system: string;
  fewshot: { input: string; output: string }[];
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

/**
 * Compiles user inputs, optional style profile, and research context into ChatMessages.
 */
export function buildMessages(
  template: Template,
  slotValues: Record<string, string>,
  styleProfile?: StyleProfile | null,
  research?: string | null
): ChatMessage[] {
  // 1. Build the system prompt
  let systemContent = template.system;

  // 2. Append style profile traits if present
  if (styleProfile?.derived) {
    const traits = styleProfile.derived;
    systemContent += `\n\n[STYLE PROFILE GUIDELINES]\n`;
    systemContent += `- Target average sentence length: ${traits.avgSentenceLength.toFixed(1)} words.\n`;
    systemContent += `- Emoji usage frequency: ${(traits.emojiFrequency * 100).toFixed(1)}% of sentences.\n`;
    systemContent += `- Tone rhythm: ${traits.lineBreakRhythm}.\n`;
    systemContent += `- First person pronoun usage: ${(traits.firstPersonRatio * 100).toFixed(1)}%.\n`;
    systemContent += `Emulate the sentence length, line break rhythm, and tone described in the style profile above. Do not diverge from these formatting styles.`;
  }

  // 3. Append research context instructions if present
  if (research) {
    systemContent += `\n\n[RESEARCH CONTEXT]\n${research}\n\n`;
    systemContent += `Integrate the above research facts into the post. When using facts, cite the sources naturally in text (e.g. "According to TechCrunch..." or "a recent report by Gartner indicates..."). Do NOT use markdown links, only plain text citations.`;
  }

  // 4. Build user input string by interpolating slot values
  const userLines = template.slots.map((slot) => {
    const humanName = slot.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    const val = slotValues[slot] || '';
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
