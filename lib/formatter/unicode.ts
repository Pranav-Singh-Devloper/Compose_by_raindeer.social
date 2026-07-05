export const BULLETS = {
  bullet: '•',
  triangle: '▸',
  arrow: '→',
};

export const LINE_SPACER = '\u2800'; // Braille pattern blank (invisible line spacer)

// Helper to convert character code point to another based on ranges
function mapChar(codePoint: number, style: 'bold' | 'italic' | 'boldItalic' | 'monospace'): number {
  if (style === 'bold') {
    if (codePoint >= 65 && codePoint <= 90) return codePoint + 119743;
    if (codePoint >= 97 && codePoint <= 122) return codePoint + 119737;
    if (codePoint >= 48 && codePoint <= 57) return codePoint + 120734;
  }
  
  if (style === 'italic') {
    if (codePoint === 104) return 8462; // 'h' maps to U+210E
    if (codePoint >= 65 && codePoint <= 90) return codePoint + 119795;
    if (codePoint >= 97 && codePoint <= 122) return codePoint + 119789;
  }
  
  if (style === 'boldItalic') {
    if (codePoint >= 65 && codePoint <= 90) return codePoint + 119847;
    if (codePoint >= 97 && codePoint <= 122) return codePoint + 119841;
  }
  
  if (style === 'monospace') {
    if (codePoint >= 65 && codePoint <= 90) return codePoint + 120367;
    if (codePoint >= 97 && codePoint <= 122) return codePoint + 120361;
    if (codePoint >= 48 && codePoint <= 57) return codePoint + 120774;
  }
  
  return codePoint;
}

// Convert styled code point back to standard ASCII
function unmapChar(codePoint: number): number {
  // Bold
  if (codePoint >= 119808 && codePoint <= 119833) return codePoint - 119743;
  if (codePoint >= 119834 && codePoint <= 119859) return codePoint - 119737;
  if (codePoint >= 120782 && codePoint <= 120791) return codePoint - 120734;
  
  // Italic
  if (codePoint === 8462) return 104; // U+210E -> 'h'
  if (codePoint >= 119860 && codePoint <= 119885) return codePoint - 119795;
  if (codePoint >= 119886 && codePoint <= 119911) return codePoint - 119789;
  
  // Bold Italic
  if (codePoint >= 119912 && codePoint <= 119937) return codePoint - 119847;
  if (codePoint >= 119938 && codePoint <= 119963) return codePoint - 119841;
  
  // Monospace
  if (codePoint >= 120432 && codePoint <= 120457) return codePoint - 120367;
  if (codePoint >= 120458 && codePoint <= 120483) return codePoint - 120361;
  if (codePoint >= 120822 && codePoint <= 120831) return codePoint - 120774;
  
  return codePoint;
}

export function format(text: string, style: 'bold' | 'italic' | 'boldItalic' | 'monospace'): string {
  const result: string[] = [];
  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp !== undefined) {
      result.push(String.fromCodePoint(mapChar(cp, style)));
    } else {
      result.push(char);
    }
  }
  return result.join('');
}

export function bold(text: string): string { return format(text, 'bold'); }
export function italic(text: string): string { return format(text, 'italic'); }
export function boldItalic(text: string): string { return format(text, 'boldItalic'); }
export function monospace(text: string): string { return format(text, 'monospace'); }

export function unformat(text: string): string {
  const result: string[] = [];
  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp !== undefined) {
      result.push(String.fromCodePoint(unmapChar(cp)));
    } else {
      result.push(char);
    }
  }
  return result.join('');
}

function isAlphanumericCodePoint(cp: number): boolean {
  if (cp >= 65 && cp <= 90) return true;
  if (cp >= 97 && cp <= 122) return true;
  if (cp >= 48 && cp <= 57) return true;
  return false;
}

function isStyledCodePoint(cp: number): boolean {
  // Bold
  if (cp >= 119808 && cp <= 119833) return true;
  if (cp >= 119834 && cp <= 119859) return true;
  if (cp >= 120782 && cp <= 120791) return true;
  
  // Italic
  if (cp === 8462) return true;
  if (cp >= 119860 && cp <= 119885) return true;
  if (cp >= 119886 && cp <= 119911) return true;
  
  // Bold Italic
  if (cp >= 119912 && cp <= 119937) return true;
  if (cp >= 119938 && cp <= 119963) return true;
  
  // Monospace
  if (cp >= 120432 && cp <= 120457) return true;
  if (cp >= 120458 && cp <= 120483) return true;
  if (cp >= 120822 && cp <= 120831) return true;
  
  return false;
}

export function styledRatio(text: string): number {
  let totalAlphanumeric = 0;
  let styledAlphanumeric = 0;
  
  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp !== undefined) {
      const isStyled = isStyledCodePoint(cp);
      const plainCp = isStyled ? unmapChar(cp) : cp;
      const isAlphanumeric = isAlphanumericCodePoint(plainCp);
      
      if (isAlphanumeric) {
        totalAlphanumeric++;
        if (isStyled) {
          styledAlphanumeric++;
        }
      }
    }
  }
  
  return totalAlphanumeric === 0 ? 0 : styledAlphanumeric / totalAlphanumeric;
}
