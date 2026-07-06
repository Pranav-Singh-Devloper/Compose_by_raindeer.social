import { describe, it, expect } from 'vitest';
import { escapeLtf } from '../../lib/linkedin/ltf';

describe('Little Text Format Escaping', () => {
  it('should handle empty strings and basic text', () => {
    expect(escapeLtf('')).toBe('');
    expect(escapeLtf('Hello World')).toBe('Hello World');
  });

  it('should escape all reserved characters individually', () => {
    expect(escapeLtf('\\')).toBe('\\\\');
    expect(escapeLtf('|')).toBe('\\|');
    expect(escapeLtf('{')).toBe('\\{');
    expect(escapeLtf('}')).toBe('\\}');
    expect(escapeLtf('@')).toBe('\\@');
    expect(escapeLtf('[')).toBe('\\[');
    expect(escapeLtf(']')).toBe('\\]');
    expect(escapeLtf('(')).toBe('\\(');
    expect(escapeLtf(')')).toBe('\\)');
    expect(escapeLtf('<')).toBe('\\<');
    expect(escapeLtf('>')).toBe('\\>');
    expect(escapeLtf('#')).toBe('\\#');
    expect(escapeLtf('*')).toBe('\\*');
    expect(escapeLtf('_')).toBe('\\_');
    expect(escapeLtf('~')).toBe('\\~');
  });

  it('should escape a torture string of combined unescaped reserved characters', () => {
    // In memory: \|{}@[]()<>#*_~ (where \ is unescaped, and followed by |, so it escapes |)
    // If we want a string containing a literal unescaped backslash followed by a space, then other unescaped characters:
    // Memory: \ | { } @ [ ] ( ) < > # * _ ~
    const input = '\\ | { } @ [ ] ( ) < > # * _ ~';
    const expected = '\\\\ \\| \\{ \\} \\@ \\[ \\] \\( \\) \\< \\> \\# \\* \\_ \\~';
    expect(escapeLtf(input)).toBe(expected);
  });

  it('should not double-escape already-escaped sequences', () => {
    // In memory: Hello \* World -> stays Hello \* World
    expect(escapeLtf('Hello \\* World')).toBe('Hello \\* World');
    
    // In memory: Hello \\ World -> stays Hello \\ World
    expect(escapeLtf('Hello \\\\ World')).toBe('Hello \\\\ World');
    
    // In memory: Double escape: \\*
    // First backslash escapes the second backslash.
    // The asterisk is unescaped, so it must be escaped to \*
    // Total in memory: \\\*
    // In JS literal: 'Double escape: \\\\\\*'
    expect(escapeLtf('Double escape: \\\\*')).toBe('Double escape: \\\\\\*');
  });

  it('should escape parenthetical sentences and URLs with parentheses safely', () => {
    // Normal parenthetical sentence
    expect(escapeLtf('This is (important).')).toBe('This is \\(important\\).');
    
    // URL containing ()
    expect(escapeLtf('Check: https://google.com/search?q=(test)')).toBe(
      'Check: https://google.com/search?q=\\(test\\)'
    );
  });

  it('should preserve styled Unicode formatting and emojis', () => {
    const styledText = '𝗧𝗵𝗶𝘀 𝗶𝘀 𝗯𝗼𝗹𝗱 𝗮𝗻𝗱 𝘪𝘵𝘢𝘭𝘪𝘤.';
    expect(escapeLtf(styledText)).toBe(styledText);

    const emojiText = 'Hello 🚀🔥💡!';
    expect(escapeLtf(emojiText)).toBe(emojiText);
  });

  it('should handle complex mixed inputs', () => {
    // In memory: Hey @user! Check out \#Compose (by raindeer.social) *it is great* \_test\_
    // Expected in memory: Hey \@user! Check out \#Compose \(by raindeer.social\) \*it is great\* \_test\_
    const input = 'Hey @user! Check out \\#Compose (by raindeer.social) *it is great* \\_test\\_';
    const expected = 'Hey \\@user! Check out \\#Compose \\(by raindeer.social\\) \\*it is great\\* \\_test\\_';
    expect(escapeLtf(input)).toBe(expected);
  });
});
