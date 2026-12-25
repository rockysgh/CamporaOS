'use client';

import type { User as FirebaseUser } from 'firebase/auth';

let verifiedAuthKeyInMemory: string | null = null;

export function markOtpVerifiedInMemory(authKey?: string | null) {
  verifiedAuthKeyInMemory = authKey || null;
}

export function clearOtpVerifiedInMemory() {
  verifiedAuthKeyInMemory = null;
}

export async function getSignInProviderAndAuthKey(user: FirebaseUser): Promise<{
  signInProvider: string;
  authKey: string;
  idToken: string;
}> {
  const [tokenResult, idToken] = await Promise.all([
    user.getIdTokenResult(),
    user.getIdToken(),
  ]);
  const signInProvider =
    (tokenResult.signInProvider as string | undefined) ||
    user.providerData[0]?.providerId ||
    'password';
  const authTime =
    (tokenResult.claims?.auth_time as number | string | undefined) ??
    user.metadata.lastSignInTime ??
    '';
  return {
    signInProvider,
    authKey: `${user.uid}:${authTime}`,
    idToken,
  };
}

export async function isEmailLoginOtpVerified(user: FirebaseUser): Promise<{
  requiresVerificationLink: boolean;
  requiresOtp: boolean;
  signInProvider: string;
}> {
  const { signInProvider, authKey, idToken } = await getSignInProviderAndAuthKey(user);

  // Google Sign-In & federated SSO logins skip email-link & email OTP prompts
  if (signInProvider !== 'password') {
    return {
      requiresVerificationLink: false,
      requiresOtp: false,
      signInProvider,
    };
  }

  // Email verification is approved by default; require temporary OTP per Email/Password login

  if (verifiedAuthKeyInMemory && verifiedAuthKeyInMemory === authKey) {
    return {
      requiresVerificationLink: false,
      requiresOtp: false,
      signInProvider,
    };
  }

  try {
    const res = await fetch('/api/auth/otp', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.verified) {
      if (data.authKey) {
        verifiedAuthKeyInMemory = data.authKey;
      } else {
        verifiedAuthKeyInMemory = authKey;
      }
      return {
        requiresVerificationLink: false,
        requiresOtp: false,
        signInProvider,
      };
    }
  } catch {
    // Fall through to requiring OTP
  }

  return {
    requiresVerificationLink: false,
    requiresOtp: true,
    signInProvider,
  };
}
