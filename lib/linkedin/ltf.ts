/**
 * LinkedIn Commentary "Little Text Format" Escaping Utility.
 * 
 * Verified against the official Microsoft LinkedIn Marketing API documentation:
 * https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/little-text-format
 * 
 * Reserved characters listed on the official grammar specification:
 * | { } @ [ ] ( ) < > # * _ ~ \
 * 
 * These must be backslash-escaped (with "\" escaped first) to prevent posts 
 * from being rejected or mangled. We use an O(N) character-by-character scanner
 * to escape them while avoiding double-escaping for already-escaped sequences.
 */

export const LTF_RESERVED_CHARS = [
  '\\', '|', '{', '}', '@', '[', ']', '(', ')', '<', '>', '#', '*', '_', '~'
] as const;

const RESERVED_SET = new Set<string>(LTF_RESERVED_CHARS);

/**
 * Escapes commentary text for the LinkedIn Little Text Format.
 * Leaves already-escaped sequences (e.g. "\*", "\\") untouched to prevent double-escaping.
 * Preserves emojis and non-ASCII Unicode formatting.
 */
export function escapeLtf(text: string): string {
  if (!text) return '';

  let result = '';
  const len = text.length;

  for (let i = 0; i < len; i++) {
    const char = text[i];

    if (char === '\\') {
      const nextChar = text[i + 1];
      if (nextChar && RESERVED_SET.has(nextChar)) {
        // Character is already escaped, output sequence verbatim and skip nextChar
        result += '\\' + nextChar;
        i++;
      } else {
        // Unescaped backslash, escape it
        result += '\\\\';
      }
    } else if (RESERVED_SET.has(char)) {
      // Unescaped reserved character, escape it
      result += '\\' + char;
    } else {
      result += char;
    }
  }

  return result;
}
