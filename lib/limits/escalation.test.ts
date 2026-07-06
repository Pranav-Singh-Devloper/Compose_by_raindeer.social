import { describe, it, expect } from 'vitest';
import { classifyRateLimitError } from './escalation';

describe('429 Rate Limit Classifier', () => {
  it('should classify daily request limit (RPD) from the error message body', () => {
    const errorBody = {
      error: {
        message: 'Rate limit reached for model llama-3.3-70b: requests per day limit exhausted (14400 / 14400). Please try again tomorrow.',
      },
    };
    const headers = new Headers();

    const escalation = classifyRateLimitError(errorBody, headers);
    expect(escalation.errorType).toBe('RPD');
    expect(escalation.message).toContain('Daily request limit (RPD)');
    expect(escalation.suggestion).toContain('Switch to another Groq key');
  });

  it('should classify daily token limit (TPD) from the error message body', () => {
    const errorBody = {
      error: {
        message: 'Rate limit reached for model llama-3.3-70b: tokens per day limit exhausted (3000000 / 3000000).',
      },
    };
    const headers = new Headers();

    const escalation = classifyRateLimitError(errorBody, headers);
    expect(escalation.errorType).toBe('TPD');
    expect(escalation.message).toContain('Daily token limit (TPD)');
    expect(escalation.suggestion).toContain('Switch to another Groq key');
  });

  it('should classify requests per minute (RPM) limit from the error message body', () => {
    const errorBody = {
      error: {
        message: 'Rate limit reached for model llama-3.3-70b: requests per minute (rpm) exceeded. Limit is 30, requested 31.',
      },
    };
    const headers = new Headers({ 'retry-after': '20' });

    const escalation = classifyRateLimitError(errorBody, headers);
    expect(escalation.errorType).toBe('RPM');
    expect(escalation.message).toContain('Per-minute request limit (RPM)');
    expect(escalation.suggestion).toContain('switch to a different model');
    expect(escalation.retryAfterSeconds).toBe(20);
  });

  it('should classify tokens per minute (TPM) limit from the error message body', () => {
    const errorBody = {
      error: {
        message: 'Rate limit reached for model llama-3.1-8b: tokens per minute (tpm) exceeded. Requested 8000, remaining 3000.',
      },
    };
    const headers = new Headers({ 'retry-after': '15.5s' });

    const escalation = classifyRateLimitError(errorBody, headers);
    expect(escalation.errorType).toBe('TPM');
    expect(escalation.message).toContain('Per-minute token limit (TPM)');
    expect(escalation.suggestion).toContain('switch to a different model');
    expect(escalation.retryAfterSeconds).toBe(15.5);
  });

  it('should fallback to duration check if body does not match but reset is long', () => {
    const errorBody = {
      error: {
        message: 'Generic rate limit exceeded.',
      },
    };
    // Reset of requests resets daily in hours (e.g. 2h15m = 8100s)
    const headers = new Headers({ 'x-ratelimit-reset-requests': '2h15m' });

    const escalation = classifyRateLimitError(errorBody, headers);
    expect(escalation.errorType).toBe('RPD');
    expect(escalation.retryAfterSeconds).toBe(8100);
  });

  it('should fallback to RPM if body is generic and reset is short', () => {
    const errorBody = {
      error: {
        message: 'Too many requests.',
      },
    };
    const headers = new Headers({ 'retry-after': '3.2' });

    const escalation = classifyRateLimitError(errorBody, headers);
    expect(escalation.errorType).toBe('RPM');
    expect(escalation.retryAfterSeconds).toBe(3.2);
  });
});
