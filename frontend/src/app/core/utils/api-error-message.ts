import { HttpErrorResponse } from '@angular/common/http';

type ApiErrorBody = {
  message?: string;
  title?: string;
  validationErrors?: Record<string, string[] | string>;
  errors?: Record<string, string[] | string>;
};

export function getApiErrorMessage(error: HttpErrorResponse): string {
  if (error.status === 0) return 'Unable to connect to the server. Check your connection and try again.';
  const fallback = statusFallback(error.status);
  const body = error.error as ApiErrorBody | string | null;
  if (typeof body === 'string') return safeEnglish(body, fallback);

  const validation = body?.validationErrors ?? body?.errors;
  if (validation) {
    const messages = Object.values(validation)
      .flatMap(value => Array.isArray(value) ? value : [value])
      .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      .map(value => safeEnglish(value, 'Please review the entered information and correct the highlighted fields.'));
    if (messages.length) return [...new Set(messages)].join(' • ');
  }
  if (body?.message?.trim()) return safeEnglish(body.message, fallback);
  if (body?.title?.trim()) return safeEnglish(body.title, fallback);
  return fallback;
}

function safeEnglish(message: string, fallback: string): string {
  const value = message.trim();
  const containsArabic = /[\u0600-\u06ff]/.test(value);
  const containsBrokenEncoding = /(?:Ø|Ù|Ã|Â|â€|ðŸ)/.test(value);
  const looksLikeHtml = /<\/?(?:html|body|script|style)[\s>]/i.test(value);
  const looksLikeException = /(?:\b(?:System|Microsoft)\.[A-Za-z0-9_.]+Exception\b|\bat\s+[A-Za-z0-9_.]+\([^)]*\)|stack\s*trace|developerexceptionpage|\bHEADERS\s*={2,}|---\s*End of inner exception|[A-Z]:\\[^\r\n]+:\s*line\s+\d+)/i.test(value);
  const isUnreasonablyLong = value.length > 1000;
  return value && !containsArabic && !containsBrokenEncoding && !looksLikeHtml && !looksLikeException && !isUnreasonablyLong
    ? value
    : fallback;
}

function statusFallback(status: number): string {
  if (status === 400 || status === 422) return 'Please review the entered information and try again.';
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested resource could not be found.';
  if (status === 409) return 'This action conflicts with existing data. Refresh the page and try again.';
  if (status === 413) return 'The selected file is too large.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status === 504) return 'The operation took too long to complete. Please try again.';
  if (status >= 500) return 'A server error occurred. Please try again shortly.';
  return 'An unexpected error occurred. Please try again.';
}
