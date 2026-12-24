import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyAuthDeepLink } from '../src/lib/authDeepLink.ts';

test('ignores empty and SOS widget URLs', () => {
  assert.equal(classifyAuthDeepLink('').kind, 'ignore');
  assert.equal(classifyAuthDeepLink('medifamily://sos').kind, 'ignore');
});

test('classifies valid confirmation deep link as email_confirmation', () => {
  const res = classifyAuthDeepLink('exp://192.168.1.5:8081/--/signin?code=abc123');
  assert.equal(res.kind, 'email_confirmation');
  assert.equal(res.error, null);
  assert.equal(res.isExpiredOrUsed, false);
  assert.equal(res.params.code, 'abc123');
});

test('flags otp_expired hash fragment on confirmation redirect', () => {
  const res = classifyAuthDeepLink(
    'medifamily://signin#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
  );
  assert.equal(res.kind, 'email_confirmation');
  assert.equal(res.isExpiredOrUsed, true);
  assert.equal(res.errorCode, 'otp_expired');
  assert.equal(res.error, 'Email link is invalid or has expired');
});

test('classifies recovery redirect and pending reset fallback cleanly', () => {
  const recovery = classifyAuthDeepLink('medifamily://reset?code=rec_999');
  assert.equal(recovery.kind, 'recovery');
  assert.equal(recovery.isExpiredOrUsed, false);

  const fallback = classifyAuthDeepLink('medifamily://?code=rec_fallback', {
    forceRecoveryIfAuthCode: true,
  });
  assert.equal(fallback.kind, 'recovery');

  const explicitSignup = classifyAuthDeepLink(
    'medifamily://signin?code=sig_111&type=signup',
    { forceRecoveryIfAuthCode: true }
  );
  assert.equal(explicitSignup.kind, 'email_confirmation');
});

test('keeps Google OAuth callbacks on signup or signin as oauth', () => {
  const fromSignUp = classifyAuthDeepLink(
    'exp://192.168.1.5:8081/--/signup?oauth=1&code=g_123',
    { forceRecoveryIfAuthCode: true }
  );
  assert.equal(fromSignUp.kind, 'oauth');

  const fromSignIn = classifyAuthDeepLink(
    'medifamily://signin?oauth=1&code=g_456',
    { forceRecoveryIfAuthCode: true }
  );
  assert.equal(fromSignIn.kind, 'oauth');
});
