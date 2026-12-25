import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../../../../firebase-applet-config.json';

const OTP_VERIFIER_APP_NAME = 'campora-otp-id-verifier';
const OTP_COOKIE_NAME = 'campora_otp_session';
const OTP_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_SECONDS = 12 * 60 * 60;
const MAX_VERIFY_ATTEMPTS = 5;

const globalForOtp = globalThis as typeof globalThis & {
  __camporaOtpSecret?: string;
  __camporaOtpChallenges?: Map<string, { attempts: number; used: boolean; exp: number }>;
};

function getSigningSecret(): string {
  const envSecret = process.env.OTP_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalForOtp.__camporaOtpSecret) {
    globalForOtp.__camporaOtpSecret = randomBytes(32).toString('hex');
  }
  return globalForOtp.__camporaOtpSecret;
}

function getChallengeStore() {
  if (!globalForOtp.__camporaOtpChallenges) {
    globalForOtp.__camporaOtpChallenges = new Map();
  }
  const now = Date.now();
  for (const [key, entry] of globalForOtp.__camporaOtpChallenges.entries()) {
    if (entry.exp <= now) {
      globalForOtp.__camporaOtpChallenges.delete(key);
    }
  }
  return globalForOtp.__camporaOtpChallenges;
}

function getVerifierAuth() {
  const existing = getApps().find((a) => a.name === OTP_VERIFIER_APP_NAME);
  const app =
    existing ||
    initializeApp(
      {
        projectId: firebaseConfig.projectId,
      },
      OTP_VERIFIER_APP_NAME
    );
  return getAuth(app);
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function signToken(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T extends Record<string, unknown>>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.length <= 2 ? local[0] || '*' : `${local.slice(0, 2)}***`;
  return `${visible}@${domain}`;
}

function isSameOriginPost(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

function isHttpsRequest(req: NextRequest): boolean {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim() === 'https';
  }
  return req.nextUrl.protocol === 'https:';
}

function buildSessionCookieHeader(req: NextRequest, value: string, maxAgeSeconds: number): string {
  const https = isHttpsRequest(req);
  const parts = [
    `${OTP_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

async function authenticateBearer(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  // verifyIdToken uses Google public certificates and requires no IAM permissions
  const decoded = await getVerifierAuth().verifyIdToken(token);
  return decoded;
}

export async function GET(req: NextRequest) {
  try {
    const decoded = await authenticateBearer(req);
    if (!decoded) {
      return NextResponse.json({ verified: false, error: 'Unauthorized' }, { status: 401 });
    }

    const signInProvider = decoded.firebase?.sign_in_provider;
    if (signInProvider && signInProvider !== 'password') {
      return NextResponse.json({ verified: true, bypass: true });
    }

    const rawCookie = req.cookies.get(OTP_COOKIE_NAME)?.value;
    if (!rawCookie) {
      return NextResponse.json({ verified: false });
    }

    const session = verifyToken<{ uid: string; authTime: number; exp: number }>(
      decodeURIComponent(rawCookie)
    );
    const valid =
      Boolean(session) &&
      session!.uid === decoded.uid &&
      session!.authTime === (decoded.auth_time || 0) &&
      session!.exp > Date.now();

    return NextResponse.json({
      verified: valid,
      authKey: valid ? `${decoded.uid}:${decoded.auth_time || 0}` : null,
    });
  } catch {
    return NextResponse.json({ verified: false }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginPost(req)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = typeof body?.action === 'string' ? body.action : '';

    if (action === 'logout') {
      const res = NextResponse.json({ ok: true });
      res.headers.set('Set-Cookie', buildSessionCookieHeader(req, '', 0));
      return res;
    }

    const decoded = await authenticateBearer(req);
    if (!decoded) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const email = decoded.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Account email is missing.' }, { status: 400 });
    }

    const authTime = decoded.auth_time || 0;

    if (action === 'send') {
      const otp = String(randomInt(100000, 1000000));
      const jti = randomUUID();
      const exp = Date.now() + OTP_TTL_MS;
      const otpHash = sha256Hex(`${jti}:${otp}`);

      const store = getChallengeStore();
      store.set(jti, { attempts: 0, used: false, exp });

      const challengeToken = signToken({
        jti,
        uid: decoded.uid,
        email,
        authTime,
        otpHash,
        exp,
      });

      const subject = `Your Campora OS Temporary Login OTP: ${otp}`;
      const textBody = [
        `Your Campora OS 6-digit temporary login OTP is: ${otp}`,
        '',
        `This code expires in 10 minutes and is valid only for your current login to ${email}.`,
      ].join('\n');

      return NextResponse.json({
        challengeToken,
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        maskedEmail: maskEmail(email),
        demoEmailPreview: {
          from: 'Campora OS <temp-otp@camporaos.edu>',
          to: email,
          subject,
          textBody,
          otp,
        },
      });
    }

    if (action === 'verify') {
      const challengeToken = typeof body?.challengeToken === 'string' ? body.challengeToken : '';
      const otpInput = typeof body?.otp === 'string' ? body.otp.trim() : '';

      if (!challengeToken || !/^\d{6}$/.test(otpInput)) {
        return NextResponse.json({ error: 'Enter a valid 6-digit OTP.' }, { status: 400 });
      }

      const payload = verifyToken<{
        jti: string;
        uid: string;
        email: string;
        authTime: number;
        otpHash: string;
        exp: number;
      }>(challengeToken);

      if (!payload) {
        return NextResponse.json({ error: 'Invalid OTP session. Request a new code.' }, { status: 400 });
      }

      if (Date.now() > payload.exp) {
        return NextResponse.json({ error: 'This OTP has expired. Request a new code.' }, { status: 400 });
      }

      if (
        payload.uid !== decoded.uid ||
        payload.email !== email ||
        payload.authTime !== authTime
      ) {
        return NextResponse.json({ error: 'OTP does not match the active login session.' }, { status: 403 });
      }

      const store = getChallengeStore();
      const state = store.get(payload.jti);
      if (state?.used) {
        return NextResponse.json({ error: 'This OTP has already been used. Request a new code.' }, { status: 400 });
      }
      if (state && state.attempts >= MAX_VERIFY_ATTEMPTS) {
        return NextResponse.json(
          { error: 'Too many failed OTP attempts. Request a new code.' },
          { status: 429 }
        );
      }

      const submittedHash = Buffer.from(sha256Hex(`${payload.jti}:${otpInput}`));
      const expectedHash = Buffer.from(payload.otpHash);
      const isMatch =
        submittedHash.length === expectedHash.length && timingSafeEqual(submittedHash, expectedHash);

      if (!isMatch) {
        const nextAttempts = (state?.attempts || 0) + 1;
        store.set(payload.jti, { attempts: nextAttempts, used: false, exp: payload.exp });
        const remaining = Math.max(0, MAX_VERIFY_ATTEMPTS - nextAttempts);
        return NextResponse.json(
          {
            error:
              remaining > 0
                ? `Incorrect 6-digit OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`
                : 'Too many incorrect attempts. Request a new code.',
          },
          { status: 400 }
        );
      }

      store.set(payload.jti, { attempts: state?.attempts || 0, used: true, exp: payload.exp });

      const sessionToken = signToken({
        uid: decoded.uid,
        authTime,
        exp: Date.now() + SESSION_TTL_SECONDS * 1000,
      });

      const res = NextResponse.json({
        verified: true,
        authKey: `${decoded.uid}:${authTime}`,
      });
      res.headers.set('Set-Cookie', buildSessionCookieHeader(req, sessionToken, SESSION_TTL_SECONDS));
      return res;
    }

    return NextResponse.json({ error: 'Unsupported OTP action.' }, { status: 400 });
  } catch (error: any) {
    console.error('OTP handler error:', error);
    return NextResponse.json({ error: error?.message || 'OTP verification failed.' }, { status: 500 });
  }
}
