import { describe, it, expect } from 'vitest';
import {
  bold,
  italic,
  boldItalic,
  monospace,
  underline,
  strikethrough,
  unformat,
  styledRatio,
  BULLETS,
  LINE_SPACER,
} from './unicode';

describe('Unicode Formatter', () => {
  it('should format bold style and unformat back correctly', () => {
    const text = 'Hello 123 World';
    const styled = bold(text);
    expect(styled).not.toBe(text);
    expect(unformat(styled)).toBe(text);
  });

  it('should toggle bold style off when applied twice', () => {
    const text = 'Hello';
    const styled = bold(text);
    const toggledBack = bold(styled);
    expect(toggledBack).toBe(text);
  });

  it('should format italic style (including h) and unformat back correctly', () => {
    const text = 'hello';
    const styled = italic(text);
    expect(styled).not.toBe(text);
    expect(unformat(styled)).toBe(text);
  });

  it('should toggle italic style off when applied twice', () => {
    const text = 'hello';
    const styled = italic(text);
    const toggledBack = italic(styled);
    expect(toggledBack).toBe(text);
  });

  it('should format boldItalic style and unformat back correctly', () => {
    const text = 'BoldItalic';
    const styled = boldItalic(text);
    expect(styled).not.toBe(text);
    expect(unformat(styled)).toBe(text);
  });

  it('should format monospace style and unformat back correctly', () => {
    const text = 'mono 098';
    const styled = monospace(text);
    expect(styled).not.toBe(text);
    expect(unformat(styled)).toBe(text);
  });

  it('should format underline and toggle it back correctly', () => {
    const text = 'underlined text';
    const styled = underline(text);
    expect(styled).toContain('\u0332');
    expect(unformat(styled)).toBe(text);
    
    const toggledBack = underline(styled);
    expect(toggledBack).toBe(text);
  });

  it('should format strikethrough and toggle it back correctly', () => {
    const text = 'strikethrough text';
    const styled = strikethrough(text);
    expect(styled).toContain('\u0336');
    expect(unformat(styled)).toBe(text);
    
    const toggledBack = strikethrough(styled);
    expect(toggledBack).toBe(text);
  });

  it('should preserve emojis and special characters', () => {
    const text = 'Hello 🚀! 🔥';
    const styled = bold(text);
    expect(styled).toContain('🚀');
    expect(styled).toContain('🔥');
    expect(unformat(styled)).toBe(text);
  });

  it('should calculate correct styledRatio', () => {
    const text = 'Hello';
    const styled = bold(text);
    const mixed = styled + ' World'; // 'Hello' (5 styled) + ' World' (5 unstyled alphanumeric)
    
    expect(styledRatio(styled)).toBe(1);
    expect(styledRatio(text)).toBe(0);
    expect(styledRatio(mixed)).toBe(0.5); // 5 out of 10 are styled
  });

  it('should handle bullet helpers and line spacer', () => {
    expect(BULLETS.bullet).toBe('•');
    expect(BULLETS.triangle).toBe('▸');
    expect(BULLETS.arrow).toBe('→');
    expect(LINE_SPACER).toBe('\u2800');
  });
});
