// CALIBRATE against real LinkedIn
export const LINKEDIN_PREVIEW_THEMES = {
  light: {
    canvas: '#F4F2EE',
    card: '#FFFFFF',
    text: 'rgba(0,0,0,0.9)',
    text2: 'rgba(0,0,0,0.6)',
    divider: '#E8E8E8',
    link: '#0A66C2',
  },
  dark: {
    canvas: '#000000',
    card: '#1B1F23',
    text: 'rgba(255,255,255,0.9)',
    text2: 'rgba(255,255,255,0.6)',
    divider: '#38434F',
    link: '#71B7FB',
  },
};

export const LINKEDIN_DEVICE_CONFIGS = {
  desktop: {
    widthPx: 552,
    paddingPx: 16,
    fontStack: '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Fira Sans", Ubuntu, Oxygen, "Oxygen Sans", Cantarell, "Droid Sans", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Lucida Grande", Helvetica, Arial, sans-serif',
    fontSizePx: 14,
    lineHeightPx: 20,
    
    // CALIBRATE: Line limit and character heuristic for truncation
    maxLinesLimit: 3, 
    charLimitHeuristic: 210,
  },
  mobile: {
    widthPx: 390,
    paddingPx: 12,
    fontStack: '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Fira Sans", Ubuntu, Oxygen, "Oxygen Sans", Cantarell, "Droid Sans", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Lucida Grande", Helvetica, Arial, sans-serif',
    fontSizePx: 14,
    lineHeightPx: 19.6,
    
    // CALIBRATE: Line limit and character heuristic for truncation
    maxLinesLimit: 2, 
    charLimitHeuristic: 140,
  },
};
