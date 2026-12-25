'use client';

import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signOut,
  updateProfile,
} from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';

const PROVISIONER_APP_NAME = 'campora-user-provisioner';

function getProvisionerApp(): FirebaseApp {
  const existing = getApps().find((app) => app.name === PROVISIONER_APP_NAME);
  return existing || initializeApp(firebaseConfig, PROVISIONER_APP_NAME);
}

export type ClientProvisionResult =
  | {
      status: 'created';
      uid: string;
      temporaryPassword: string;
      error: null;
    }
  | {
      status: 'existing';
      uid: null;
      temporaryPassword: null;
      error: null;
    }
  | {
      status: 'provider_disabled';
      uid: null;
      temporaryPassword: null;
      error: string;
    }
  | {
      status: 'error';
      uid: null;
      temporaryPassword: null;
      error: string;
    };

/**
 * Provisions a new Firebase Auth email/password account via an isolated secondary
 * client FirebaseApp instance so the currently logged-in Admin session stays intact
 * and no server-side Firebase Admin IAM permissions are required.
 */
export async function provisionAuthAccountClient(params: {
  email: string;
  name: string;
  temporaryPassword: string;
}): Promise<ClientProvisionResult> {
  const secondaryApp = getProvisionerApp();
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      params.email,
      params.temporaryPassword
    );
    await updateProfile(credential.user, { displayName: params.name }).catch(() => {});
    return {
      status: 'created',
      uid: credential.user.uid,
      temporaryPassword: params.temporaryPassword,
      error: null,
    };
  } catch (err: any) {
    const code = err?.code || '';
    if (code === 'auth/email-already-in-use') {
      return {
        status: 'existing',
        uid: null,
        temporaryPassword: null,
        error: null,
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        status: 'provider_disabled',
        uid: null,
        temporaryPassword: null,
        error:
          'Email/Password sign-in is disabled in Firebase Console (Authentication → Sign-in method → Email/Password). Enable it to issue temporary passwords and send password-setup emails.',
      };
    }
    return {
      status: 'error',
      uid: null,
      temporaryPassword: null,
      error: err?.message || 'Unable to create Firebase Auth account.',
    };
  } finally {
    await signOut(secondaryAuth).catch(() => {});
  }
}
