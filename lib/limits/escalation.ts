import { parseResetTimeToMs } from './limits';

export type RateLimitErrorType = 'RPM' | 'TPM' | 'RPD' | 'TPD' | 'UNKNOWN';

export interface RateLimitEscalation {
  errorType: RateLimitErrorType;
  message: string;
  suggestion: string;
  retryAfterSeconds: number;
}

/**
 * Classifies a 429 error by checking the body text first, then daily vs minute headers.
 */
export function classifyRateLimitError(
  errorBody: unknown,
  headers: Headers
): RateLimitEscalation {
  const retryAfter = headers.get('retry-after') || headers.get('x-ratelimit-reset-requests') || '';
  
  let retryAfterSeconds = 0;
  if (retryAfter) {
    const ms = parseResetTimeToMs(retryAfter);
    if (ms > 0) {
      retryAfterSeconds = ms / 1000;
    } else {
      const parsed = parseFloat(retryAfter);
      retryAfterSeconds = isNaN(parsed) ? 60 : parsed;
    }
  } else {
    retryAfterSeconds = 60;
  }

  // Parse error message from body
  const errObj = errorBody as { error?: { message?: string }; message?: string } | null;
  const errorMsg = (
    errObj?.error?.message ||
    errObj?.message ||
    ''
  ).toLowerCase();
  
  let errorType: RateLimitErrorType = 'UNKNOWN';
  let message = 'Rate limit exceeded.';
  let suggestion = 'Please wait and try again.';

  if (errorMsg.includes('requests per day') || errorMsg.includes('rpd')) {
    errorType = 'RPD';
    message = 'Daily request limit (RPD) has been exhausted for this Groq key.';
    suggestion = 'Switch to another Groq key in Settings or wait until daily reset.';
  } else if (errorMsg.includes('tokens per day') || errorMsg.includes('tpd')) {
    errorType = 'TPD';
    message = 'Daily token limit (TPD) has been exhausted for this Groq key.';
    suggestion = 'Switch to another Groq key in Settings or wait until daily reset.';
  } else if (errorMsg.includes('requests per minute') || errorMsg.includes('rpm')) {
    errorType = 'RPM';
    message = 'Per-minute request limit (RPM) reached for this model.';
    suggestion = 'Try again in a few seconds or switch to a different model.';
  } else if (errorMsg.includes('tokens per minute') || errorMsg.includes('tpm')) {
    errorType = 'TPM';
    message = 'Per-minute token limit (TPM) reached for this model.';
    suggestion = 'Try again in a few seconds or switch to a different model.';
  } else {
    // Fallback: check header reset time. Daily resets are long (>30 min / 1800s)
    if (retryAfterSeconds > 1800) {
      errorType = 'RPD';
      message = 'Daily limit exceeded (determined via daily reset window).';
      suggestion = 'Switch to another Groq key in Settings or wait until daily reset.';
    } else {
      errorType = 'RPM';
      message = 'Per-minute rate limit exceeded.';
      suggestion = 'Try again in a few seconds or switch to a different model.';
    }
  }

  return {
    errorType,
    message,
    suggestion,
    retryAfterSeconds,
  };
}

/**
 * Classifies a 429 response, logs if necessary, and throws an escalation message.
 */
export async function classifyAndEscalate429(
  errorBody: unknown,
  headers: Headers,
  _model: string,
  _keyId: string
): Promise<void> {
  void _model;
  void _keyId;
  const escalation = classifyRateLimitError(errorBody, headers);
  throw new Error(
    `${escalation.message} Suggestion: ${escalation.suggestion} (Retry after ${Math.ceil(
      escalation.retryAfterSeconds
    )}s)`
  );
}
