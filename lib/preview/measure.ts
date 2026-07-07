import { LINKEDIN_DEVICE_CONFIGS } from './constants';

export interface MeasureResult {
  truncated: boolean;
  foldIndex: number;
}

export function measureFold(
  text: string,
  deviceType: 'desktop' | 'mobile',
  configOverride?: typeof LINKEDIN_DEVICE_CONFIGS.desktop
): MeasureResult {
  const config = configOverride || LINKEDIN_DEVICE_CONFIGS[deviceType];
  const { widthPx, paddingPx, fontStack, fontSizePx, lineHeightPx, maxLinesLimit, charLimitHeuristic } = config;

  if (typeof window === 'undefined') {
    // SSR Fallback using character heuristic
    const isTruncated = text.length > charLimitHeuristic;
    return {
      truncated: isTruncated,
      foldIndex: isTruncated ? charLimitHeuristic : text.length,
    };
  }

  // Create a hidden measurer element if it doesn't exist
  let measurer = document.getElementById('linkedin-text-measurer');
  if (!measurer) {
    measurer = document.createElement('div');
    measurer.id = 'linkedin-text-measurer';
    measurer.style.position = 'absolute';
    measurer.style.visibility = 'hidden';
    measurer.style.top = '-9999px';
    measurer.style.left = '-9999px';
    measurer.style.pointerEvents = 'none';
    measurer.style.whiteSpace = 'pre-wrap';
    measurer.style.wordBreak = 'break-word';
    measurer.style.overflowWrap = 'break-word';
    document.body.appendChild(measurer);
  }

  // Apply device styling
  const contentWidth = widthPx - 2 * paddingPx;
  measurer.style.width = `${contentWidth}px`;
  measurer.style.fontFamily = fontStack;
  measurer.style.fontSize = `${fontSizePx}px`;
  measurer.style.lineHeight = `${lineHeightPx}px`;

  // Measure single line height using a test char
  measurer.textContent = 'A';
  const singleLineHeight = measurer.offsetHeight || lineHeightPx;
  const heightLimit = singleLineHeight * maxLinesLimit + 1; // 1px subpixel buffer

  // Measure full text height
  measurer.textContent = text;
  const fullHeight = measurer.offsetHeight;

  if (fullHeight <= heightLimit) {
    return {
      truncated: false,
      foldIndex: text.length,
    };
  }

  // Suffix appended at truncation
  const suffix = ' ...see more';

  // Binary search for the truncation index
  let low = 0;
  let high = text.length;
  let bestIndex = 0;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const slice = text.slice(0, mid) + suffix;
    measurer.textContent = slice;
    
    const sliceHeight = measurer.offsetHeight;
    if (sliceHeight <= heightLimit) {
      bestIndex = mid;
      low = mid + 1; // Try to fit more characters
    } else {
      high = mid - 1; // Too long, back off
    }
  }

  return {
    truncated: true,
    foldIndex: bestIndex,
  };
}
