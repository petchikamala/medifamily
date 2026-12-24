export type AuthDeepLinkKind = 'ignore' | 'email_confirmation' | 'recovery' | 'oauth';

export interface ParsedAuthDeepLink {
  kind: AuthDeepLinkKind;
  params: Record<string, string>;
  error: string | null;
  errorCode: string | null;
  isExpiredOrUsed: boolean;
}

export function parseAuthParamsFromUrl(url: string): Record<string, string> {
  const result: Record<string, string> = {};

  const collect = (raw: string) => {
    if (!raw) return;
    const sp = new URLSearchParams(raw);
    sp.forEach((value, key) => {
      result[key] = value;
    });
  };

  try {
    const parsed = new URL(url);
    collect(parsed.search.replace(/^\?/, ''));
    collect(parsed.hash.replace(/^#/, ''));
  } catch {
    const hashIdx = url.indexOf('#');
    const queryIdx = url.indexOf('?');
    if (queryIdx !== -1) {
      const end = hashIdx > queryIdx ? hashIdx : url.length;
      collect(url.slice(queryIdx + 1, end));
    }
    if (hashIdx !== -1) {
      collect(url.slice(hashIdx + 1));
    }
  }

  return result;
}

export function isRecoveryUrl(url: string): boolean {
  const params = parseAuthParamsFromUrl(url);
  if (params.type === 'recovery') return true;
  return /(?:^|[:/])reset(?:[/?#]|$)/i.test(url);
}

export function isExplicitSignupConfirmationUrl(url: string): boolean {
  if (!url) return false;
  const params = parseAuthParamsFromUrl(url);
  return params.type === 'signup' || params.type === 'email';
}

export function hasAuthCredentialsInUrl(url: string): boolean {
  if (!url) return false;
  const params = parseAuthParamsFromUrl(url);
  return Boolean(
    params.code || (params.access_token && params.refresh_token)
  );
}

export function isExplicitOAuthUrl(url: string): boolean {
  if (!url) return false;
  const params = parseAuthParamsFromUrl(url);
  return params.oauth === '1';
}

export function isEmailConfirmationUrl(url: string): boolean {
  if (!url || isRecoveryUrl(url) || isExplicitOAuthUrl(url)) return false;
  if (isExplicitSignupConfirmationUrl(url)) return true;
  return /(?:^|[:/])signin(?:[/?#]|$)/i.test(url);
}

export function isExpiredOrInvalidAuthError(
  errorCode?: string | null,
  errorText?: string | null
): boolean {
  const code = (errorCode || '').toLowerCase();
  if (code === 'otp_expired') return true;
  return /expired|invalid/i.test(errorText || '');
}

export function classifyAuthDeepLink(
  url: string,
  options?: { forceRecoveryIfAuthCode?: boolean; oauthInProgress?: boolean }
): ParsedAuthDeepLink {
  if (!url || url.includes('medifamily://sos')) {
    return {
      kind: 'ignore',
      params: {},
      error: null,
      errorCode: null,
      isExpiredOrUsed: false,
    };
  }

  const params = parseAuthParamsFromUrl(url);
  const error = params.error_description || params.error || null;
  const errorCode = params.error_code || null;
  const explicitOAuth = params.oauth === '1' || Boolean(options?.oauthInProgress);
  const explicitRecovery = !explicitOAuth && isRecoveryUrl(url);
  const explicitSignup = !explicitOAuth && isExplicitSignupConfirmationUrl(url);
  const recoverFallback =
    !explicitOAuth &&
    Boolean(options?.forceRecoveryIfAuthCode) &&
    !explicitSignup &&
    (hasAuthCredentialsInUrl(url) || Boolean(params.token_hash));

  const kind: AuthDeepLinkKind = explicitOAuth
    ? 'oauth'
    : explicitRecovery || recoverFallback
      ? 'recovery'
      : isEmailConfirmationUrl(url)
        ? 'email_confirmation'
        : 'oauth';

  return {
    kind,
    params,
    error,
    errorCode,
    isExpiredOrUsed: Boolean(error) && isExpiredOrInvalidAuthError(errorCode, error),
  };
}
