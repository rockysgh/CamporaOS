'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { type RoleAssignment, type SSOConfig, type University, type User } from '@/types/campus';
import { useToast } from '@/hooks/use-toast';
import { BrandLogo } from '@/components/brand-logo';
import {
  getDashboardPathForRole,
  isBootstrapAdminEmail,
  normalizeEmail,
  sanitizeEmailKey,
} from '@/lib/auth/roles';
import {
  createSSOAuthProvider,
  findSSOConfigForEmail,
  getSSOProviderLabel,
} from '@/lib/auth/sso';
import {
  clearOtpVerifiedInMemory,
  getSignInProviderAndAuthKey,
  isEmailLoginOtpVerified,
  markOtpVerifiedInMemory,
} from '@/lib/auth/otp-client';
import { recordDemoEmail } from '@/lib/services/notifications';
import { DEFAULT_UNIVERSITY_META } from '@/lib/campus/use-active-campus';
import { DEFAULT_UNIVERSITY_ID } from '@/lib/constants/campus';
import { useAuth, useFirestore } from '@/firebase';
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  updatePassword,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteField,
  doc,
  type DocumentData,
  getDoc,
  getDocs,
  setDoc,
  type UpdateData,
  updateDoc,
} from 'firebase/firestore';

type EmailAuthStep = 'credentials' | 'verify-otp' | 'change-password';

type DemoOtpPreview = {
  from: string;
  to: string;
  subject: string;
  textBody: string;
  otp: string;
};

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();

  const [university, setUniversity] = useState<University>(DEFAULT_UNIVERSITY_META);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ssoConfigs, setSsoConfigs] = useState<SSOConfig[]>([]);
  const [emailUnavailableReason, setEmailUnavailableReason] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Multi-gate Email/Password auth state
  const [authStep, setAuthStep] = useState<EmailAuthStep>('credentials');
  const [pendingUserEmail, setPendingUserEmail] = useState('');

  // Gate 1: Temporary 6-digit OTP state
  const [otpChallengeToken, setOtpChallengeToken] = useState<string | null>(null);
  const [otpMaskedEmail, setOtpMaskedEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpDeliveryNote, setOtpDeliveryNote] = useState<string | null>(null);
  const [demoOtpPreview, setDemoOtpPreview] = useState<DemoOtpPreview | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  // Gate 2: First-login password setup when signed in with an admin-issued temporary password
  const [pendingPasswordSetupProfile, setPendingPasswordSetupProfile] = useState<User | null>(
    null
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const isFlowBusyRef = useRef(false);
  const recoveredOtpKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get('email');
    if (emailParam) {
      setEmail(emailParam);
    }
  }, []);

  useEffect(() => {
    const loadUniversityAndSSO = async () => {
      try {
        const [univSnap, ssoSnap] = await Promise.all([
          getDoc(doc(firestore, 'universities', DEFAULT_UNIVERSITY_ID)),
          getDocs(collection(firestore, `universities/${DEFAULT_UNIVERSITY_ID}/ssoConfig`)),
        ]);
        if (univSnap.exists()) {
          setUniversity({
            ...DEFAULT_UNIVERSITY_META,
            ...(univSnap.data() as Omit<University, 'id'>),
            id: DEFAULT_UNIVERSITY_ID,
          });
        }
        setSsoConfigs(ssoSnap.docs.map((d) => ({ id: d.id, ...(d.data() as SSOConfig) })));
      } catch (err) {
        console.error('Failed to load university login metadata:', err);
      }
    };
    loadUniversityAndSSO();
  }, [firestore]);

  const matchedSSO = useMemo(
    () =>
      findSSOConfigForEmail(ssoConfigs, email) ||
      ssoConfigs.find((cfg) => cfg.enabled) ||
      null,
    [ssoConfigs, email]
  );

  const syncLocalSession = useCallback((userData: User) => {
    try {
      localStorage.setItem('userRole', userData.role);
      localStorage.setItem('userName', userData.name || 'User');
      localStorage.setItem('userEmail', userData.email || '');
      localStorage.setItem('userUniversityId', DEFAULT_UNIVERSITY_ID);
      if (userData.avatar) {
        localStorage.setItem('userAvatar', userData.avatar);
      } else {
        localStorage.removeItem('userAvatar');
      }
      if (userData.role === 'Society Head' && userData.societyName) {
        localStorage.setItem('userSociety', userData.societyName);
      } else {
        localStorage.removeItem('userSociety');
      }
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.error('Failed to sync local session metadata:', e);
    }
  }, []);

  const handleRoleRedirect = useCallback(
    (role: User['role']) => {
      router.replace(getDashboardPathForRole(role));
    },
    [router]
  );

  const ensureUserProfile = useCallback(
    async (
      uid: string,
      defaults: {
        name: string;
        email: string;
        phone?: string;
        authMethod: User['authMethod'];
        avatar?: string;
        ssoProvider?: string;
        emailVerified?: boolean;
      }
    ) => {
      const normalizedEmail = normalizeEmail(defaults.email);
      const emailKey = sanitizeEmailKey(normalizedEmail);
      const isVerified = defaults.emailVerified === true;

      const userDocRef = doc(firestore, 'users', uid);
      const userDoc = await getDoc(userDocRef);
      const existingData = userDoc.exists() ? ({ id: uid, ...userDoc.data() } as User) : null;

      let assignment: RoleAssignment | null = null;

      if (isVerified && emailKey) {
        try {
          const assignmentSnap = await getDoc(
            doc(firestore, `universities/${DEFAULT_UNIVERSITY_ID}/roleAssignments`, emailKey)
          );
          if (assignmentSnap.exists()) {
            assignment = assignmentSnap.data() as RoleAssignment;
          }
        } catch (err) {
          console.warn('Could not read email role assignment:', err);
        }
      }

      const attachedRole: User['role'] | null = assignment
        ? assignment.role
        : isVerified && isBootstrapAdminEmail(normalizedEmail)
        ? 'SuperAdmin'
        : null;
      const attachedStatus: User['status'] | null = assignment
        ? assignment.status
        : isVerified && isBootstrapAdminEmail(normalizedEmail)
        ? 'Active'
        : null;
      const attachedSociety =
        attachedRole === 'Society Head' && assignment?.societyName
          ? assignment.societyName
          : '';

      if (!existingData) {
        const resolvedRole: User['role'] = attachedRole || 'Student';
        const resolvedStatus: User['status'] = attachedStatus || 'Active';

        if (resolvedStatus !== 'Active') {
          await auth.signOut();
          throw new Error(`Your account status is "${resolvedStatus}". Contact campus administration.`);
        }

        const newUser: Omit<User, 'id'> = {
          name: assignment?.name || defaults.name || 'Campus Member',
          email: normalizedEmail,
          emailKey,
          phone: defaults.phone || '',
          authMethod: defaults.authMethod,
          ssoProvider: defaults.ssoProvider || '',
          role: resolvedRole,
          status: resolvedStatus,
          ...(assignment?.mustChangePassword ? { mustChangePassword: true } : {}),
          ...(attachedSociety ? { societyName: attachedSociety } : {}),
          universityId: DEFAULT_UNIVERSITY_ID,
          avatar: defaults.avatar || '',
        };
        await setDoc(userDocRef, newUser);
        const created = { id: uid, ...newUser } as User;
        syncLocalSession(created);
        return created;
      } else {
        const resolvedRole = attachedRole ?? existingData.role;
        const resolvedStatus = attachedStatus ?? existingData.status;
        const resolvedSociety =
          resolvedRole === 'Society Head'
            ? attachedSociety || existingData.societyName || ''
            : '';

        const updates: UpdateData<DocumentData> = {};
        if (resolvedRole !== existingData.role) updates.role = resolvedRole;
        if (resolvedStatus !== existingData.status) updates.status = resolvedStatus;
        if (existingData.universityId !== DEFAULT_UNIVERSITY_ID) {
          updates.universityId = DEFAULT_UNIVERSITY_ID;
        }
        if (normalizedEmail && existingData.email !== normalizedEmail) {
          updates.email = normalizedEmail;
        }
        if (emailKey && existingData.emailKey !== emailKey) updates.emailKey = emailKey;
        if (resolvedRole === 'Society Head') {
          if (resolvedSociety && existingData.societyName !== resolvedSociety) {
            updates.societyName = resolvedSociety;
          }
        } else if (existingData.societyName) {
          updates.societyName = deleteField();
        }
        if (defaults.authMethod && existingData.authMethod !== defaults.authMethod) {
          updates.authMethod = defaults.authMethod;
        }
        if (defaults.ssoProvider && existingData.ssoProvider !== defaults.ssoProvider) {
          updates.ssoProvider = defaults.ssoProvider;
        }

        if (Object.keys(updates).length > 0) {
          await updateDoc(userDocRef, updates);
          existingData.role = resolvedRole;
          existingData.status = resolvedStatus;
          existingData.universityId = DEFAULT_UNIVERSITY_ID;
          existingData.email = normalizedEmail || existingData.email;
          existingData.emailKey = emailKey || existingData.emailKey;
          if (resolvedSociety) {
            existingData.societyName = resolvedSociety;
          } else {
            delete existingData.societyName;
          }
        }

        if (existingData.status !== 'Active') {
          await auth.signOut();
          throw new Error(
            `Your account status is "${existingData.status}". Contact campus administration.`
          );
        }

        syncLocalSession(existingData);
        return existingData;
      }
    },
    [auth, firestore, syncLocalSession]
  );

  const beginOtpChallenge = useCallback(
    async (user: FirebaseUser) => {
      setIsSendingOtp(true);
      try {
        const idToken = await user.getIdToken(true);
        const res = await fetch('/api/auth/otp', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ action: 'send' }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.challengeToken) {
          throw new Error(data?.error || 'Could not send 6-digit login OTP.');
        }

        setPendingUserEmail(user.email || '');
        setOtpChallengeToken(data.challengeToken);
        setOtpMaskedEmail(data.maskedEmail || user.email || '');
        setOtpCode('');

        if (data.demoEmailPreview) {
          recordDemoEmail({
            id: `otp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            to: data.demoEmailPreview.to,
            from: data.demoEmailPreview.from,
            subject: data.demoEmailPreview.subject,
            body: data.demoEmailPreview.textBody,
            mode: 'demo',
            createdAt: new Date().toISOString(),
          });
          setDemoOtpPreview(data.demoEmailPreview);
          setOtpDeliveryNote(
            'Enter the temporary 6-digit OTP shown on screen below to complete sign-in.'
          );
        } else {
          setDemoOtpPreview(null);
          setOtpDeliveryNote(null);
        }

        setAuthStep('verify-otp');
      } finally {
        setIsSendingOtp(false);
      }
    },
    []
  );

  useEffect(() => {
    const checkSession = onAuthStateChanged(auth, async (user) => {
      if (!user || isFlowBusyRef.current || authStep !== 'credentials') return;

      try {
        const { signInProvider, authKey } = await getSignInProviderAndAuthKey(user);

        // Google Sign-In & federated SSO logins skip email verification links and OTP completely
        if (signInProvider !== 'password') {
          const inferredMethod: User['authMethod'] =
            signInProvider === 'google.com' ? 'google' : 'sso';
          const profile = await ensureUserProfile(user.uid, {
            name: user.displayName || user.email?.split('@')[0] || 'Campus Member',
            email: user.email || `${user.uid}@campus.local`,
            phone: user.phoneNumber || '',
            authMethod: inferredMethod,
            avatar: user.photoURL || '',
            emailVerified: user.emailVerified,
          });
          if (profile.status === 'Active') {
            handleRoleRedirect(profile.role);
          }
          return;
        }

        setPendingUserEmail(user.email || '');

        const otpStatus = await isEmailLoginOtpVerified(user);
        if (otpStatus.requiresOtp) {
          if (recoveredOtpKeyRef.current !== authKey) {
            recoveredOtpKeyRef.current = authKey;
            await beginOtpChallenge(user);
          }
          return;
        }

        const profile = await ensureUserProfile(user.uid, {
          name: user.displayName || user.email?.split('@')[0] || 'Campus Member',
          email: user.email || `${user.uid}@campus.local`,
          phone: user.phoneNumber || '',
          authMethod: 'email',
          avatar: user.photoURL || '',
          emailVerified: true,
        });
        if (profile.status === 'Active') {
          if (profile.mustChangePassword) {
            setPendingPasswordSetupProfile(profile);
            setAuthStep('change-password');
            return;
          }
          handleRoleRedirect(profile.role);
        }
      } catch (e: any) {
        const msg = e?.message || 'Unable to send 6-digit login OTP.';
        console.warn('Session recovery notice:', msg);
        setEmailUnavailableReason(msg);
        toast({
          title: 'Login OTP Could Not Be Sent',
          description: msg,
          variant: 'destructive',
        });
      }
    });
    return () => checkSession();
  }, [auth, authStep, beginOtpChallenge, ensureUserProfile, handleRoleRedirect, toast]);

  const handleCancelChallenge = async () => {
    isFlowBusyRef.current = true;
    try {
      clearOtpVerifiedInMemory();
      await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      }).catch(() => {});
      await auth.signOut().catch(() => {});
    } finally {
      recoveredOtpKeyRef.current = null;
      setAuthStep('credentials');
      setPendingUserEmail('');
      setOtpChallengeToken(null);
      setOtpMaskedEmail('');
      setOtpCode('');
      setOtpDeliveryNote(null);
      setDemoOtpPreview(null);
      setPendingPasswordSetupProfile(null);
      setPassword('');
      setIsLoading(false);
      isFlowBusyRef.current = false;
    }
  };

  const handleCollegeSSO = async () => {
    if (isLoading) return;
    const trimmedEmail = normalizeEmail(email);

    isFlowBusyRef.current = true;
    setIsLoading(true);
    try {
      if (!matchedSSO) {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({
          prompt: 'select_account',
          ...(trimmedEmail ? { login_hint: trimmedEmail } : {}),
        });
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const profile = await ensureUserProfile(user.uid, {
          name: user.displayName || trimmedEmail.split('@')[0] || 'Campus Member',
          email: user.email || trimmedEmail,
          authMethod: 'google',
          ssoProvider: `${university.shortName || university.name} SSO`,
          avatar: user.photoURL || '',
          emailVerified: user.emailVerified,
        });
        toast({ title: 'Signed In', description: `Welcome back, ${profile.name} (${profile.role}).` });
        handleRoleRedirect(profile.role);
        return;
      }

      const { provider, authMethod } = createSSOAuthProvider(matchedSSO, trimmedEmail);
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const profile = await ensureUserProfile(user.uid, {
        name: user.displayName || trimmedEmail.split('@')[0] || 'Campus Member',
        email: user.email || trimmedEmail,
        authMethod,
        ssoProvider: matchedSSO.providerName,
        avatar: user.photoURL || '',
        emailVerified: user.emailVerified,
      });
      toast({ title: 'Signed In', description: `Welcome back, ${profile.name} (${profile.role}).` });
      handleRoleRedirect(profile.role);
    } catch (error: any) {
      if (error.code === 'auth/operation-not-allowed' || error.code === 'auth/invalid-provider-id') {
        const msg = `${matchedSSO?.providerName || 'Google'} requires that provider to be enabled in Firebase Console → Authentication → Sign-in method.`;
        setEmailUnavailableReason(msg);
        toast({ title: 'Provider Not Enabled in Firebase Console', description: msg });
      } else if (error.code !== 'auth/popup-closed-by-user') {
        toast({
          title: 'College SSO Failed',
          description: error?.message || 'Unable to complete SSO sign-in.',
          variant: 'destructive',
        });
      }
      setIsLoading(false);
      isFlowBusyRef.current = false;
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailUnavailableReason(null);
    isFlowBusyRef.current = true;
    setIsLoading(true);
    try {
      const normalized = normalizeEmail(email);
      const userCredential = await signInWithEmailAndPassword(auth, normalized, password);
      const loggedInUser = userCredential.user;
      setPendingUserEmail(loggedInUser.email || normalized);

      // Verification is approved by default; trigger temporary on-screen 6-digit OTP on every Email/Password login
      await beginOtpChallenge(loggedInUser);
      setIsLoading(false);
      isFlowBusyRef.current = false;
    } catch (error: any) {
      if (error?.code === 'auth/operation-not-allowed') {
        const msg =
          'Email/Password sign-in is not enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Use College SSO above.';
        setEmailUnavailableReason(msg);
        toast({
          title: 'Email Sign-In Not Enabled Yet',
          description: 'Enable Email/Password in Firebase Console or continue with College SSO.',
        });
      } else {
        let message = error.message;
        if (
          error.code === 'auth/invalid-credential' ||
          error.code === 'auth/wrong-password' ||
          error.code === 'auth/user-not-found'
        ) {
          message =
            'Invalid email or password. If you signed up via College SSO, continue with College SSO or use Forgot password.';
        }
        toast({ title: 'Login Failed', description: message, variant: 'destructive' });
      }
      setIsLoading(false);
      isFlowBusyRef.current = false;
    }
  };

  const handleResendOtp = async () => {
    if (!auth.currentUser || isSendingOtp) return;
    try {
      await beginOtpChallenge(auth.currentUser);
      toast({
        title: 'New OTP Issued',
        description: `A fresh 6-digit login OTP was generated for ${auth.currentUser.email}.`,
      });
    } catch (err: any) {
      toast({
        title: 'Could Not Resend OTP',
        description: err?.message || 'Unable to send a new OTP.',
        variant: 'destructive',
      });
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !otpChallengeToken || isVerifyingOtp) return;

    const cleanedOtp = otpCode.replace(/\D/g, '').trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      toast({
        title: 'Invalid OTP Format',
        description: 'Enter the 6-digit numeric code.',
        variant: 'destructive',
      });
      return;
    }

    setIsVerifyingOtp(true);
    isFlowBusyRef.current = true;
    try {
      const idToken = await auth.currentUser.getIdToken();
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          action: 'verify',
          challengeToken: otpChallengeToken,
          otp: cleanedOtp,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.verified) {
        toast({
          title: 'OTP Verification Failed',
          description: data?.error || 'Incorrect or expired 6-digit OTP.',
          variant: 'destructive',
        });
        setIsVerifyingOtp(false);
        isFlowBusyRef.current = false;
        return;
      }

      markOtpVerifiedInMemory(data.authKey);

      const user = auth.currentUser;
      const profile = await ensureUserProfile(user.uid, {
        name: user.displayName || user.email?.split('@')[0] || 'Campus Member',
        email: user.email || pendingUserEmail,
        authMethod: 'email',
        emailVerified: true,
      });

      // Gate 3: If admin provisioned with temporary password, require personal password creation
      if (profile.mustChangePassword) {
        setPendingPasswordSetupProfile(profile);
        setAuthStep('change-password');
        setIsVerifyingOtp(false);
        isFlowBusyRef.current = false;
        return;
      }

      toast({
        title: 'Welcome back',
        description: `Signed in as ${profile.name} (${profile.role}).`,
      });
      handleRoleRedirect(profile.role);
    } catch (error: any) {
      toast({
        title: 'Verification Error',
        description: error?.message || 'Unable to verify OTP right now.',
        variant: 'destructive',
      });
      setIsVerifyingOtp(false);
      isFlowBusyRef.current = false;
    }
  };

  const handleCompleteNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPasswordSetupProfile || !auth.currentUser) return;
    if (newPassword.length < 6) {
      toast({
        title: 'Password Too Short',
        description: 'Choose a password with at least 6 characters.',
        variant: 'destructive',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast({
        title: 'Passwords Do Not Match',
        description: 'Confirm password must match your new password.',
        variant: 'destructive',
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updatePassword(auth.currentUser, newPassword);
      await updateDoc(doc(firestore, 'users', auth.currentUser.uid), {
        mustChangePassword: false,
      });
      const emailKey = sanitizeEmailKey(pendingPasswordSetupProfile.email);
      if (emailKey) {
        await updateDoc(
          doc(firestore, `universities/${DEFAULT_UNIVERSITY_ID}/roleAssignments`, emailKey),
          { mustChangePassword: false }
        ).catch(() => {});
      }
      toast({
        title: 'New Password Saved',
        description: `Welcome to ${university.name}, ${pendingPasswordSetupProfile.name}.`,
      });
      handleRoleRedirect(pendingPasswordSetupProfile.role);
    } catch (error: any) {
      toast({
        title: 'Password Update Failed',
        description: error?.message || 'Unable to update password.',
        variant: 'destructive',
      });
      setIsUpdatingPassword(false);
    }
  };

  if (authStep === 'verify-otp') {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md border">
          <CardHeader className="text-center space-y-2">
            <div className="flex justify-center pb-1">
              <BrandLogo
                size="lg"
                customName={
                  university.name !== DEFAULT_UNIVERSITY_META.name
                    ? university.shortName || university.name
                    : undefined
                }
                customLogoUrl={university.logoUrl}
              />
            </div>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl font-headline font-bold tracking-tight">
              Enter Temporary 6-Digit OTP
            </CardTitle>
            <CardDescription>
              Verification code generated for{' '}
              <span className="font-medium text-foreground">
                {otpMaskedEmail || pendingUserEmail || email}
              </span>
              .
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {(otpDeliveryNote || demoOtpPreview) && (
              <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground space-y-2.5">
                {otpDeliveryNote && <p>{otpDeliveryNote}</p>}
                {demoOtpPreview && (
                  <div className="flex items-center justify-between gap-2 rounded-md border bg-background px-3 py-2.5">
                    <div>
                      <span className="block text-[11px] font-medium text-muted-foreground">
                        Temporary On-Screen OTP
                      </span>
                      <code className="font-mono text-lg font-bold tracking-widest text-primary">
                        {demoOtpPreview.otp}
                      </code>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setOtpCode(demoOtpPreview.otp)}
                    >
                      Fill Code
                    </Button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-otp">6-Digit OTP</Label>
                <Input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  required
                  className="text-center font-mono text-xl tracking-[0.4em] h-12"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  disabled={isVerifyingOtp || isSendingOtp}
                />
              </div>

              <Button
                className="w-full h-10 font-semibold"
                type="submit"
                disabled={isVerifyingOtp || isSendingOtp || otpCode.length !== 6}
              >
                {isVerifyingOtp ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="mr-2 h-4 w-4" />
                )}
                Verify OTP &amp; Continue
              </Button>
            </form>

            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="flex-1 h-9 text-xs"
                onClick={handleResendOtp}
                disabled={isSendingOtp || isVerifyingOtp}
              >
                {isSendingOtp ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                )}
                Resend 6-Digit OTP
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-9 text-xs"
                onClick={handleCancelChallenge}
                disabled={isSendingOtp || isVerifyingOtp}
              >
                Back to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (authStep === 'change-password' && pendingPasswordSetupProfile) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md border">
          <CardHeader className="text-center space-y-2">
            <div className="flex justify-center pb-1">
              <BrandLogo
                size="lg"
                customName={
                  university.name !== DEFAULT_UNIVERSITY_META.name
                    ? university.shortName || university.name
                    : undefined
                }
                customLogoUrl={university.logoUrl}
              />
            </div>
            <CardTitle className="text-2xl font-headline font-bold tracking-tight">
              Create Your New Password
            </CardTitle>
            <CardDescription>
              You signed in with a temporary password for{' '}
              <span className="font-medium text-foreground">
                {pendingPasswordSetupProfile.email}
              </span>{' '}
              ({pendingPasswordSetupProfile.role}). Set a new personal password to continue.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleCompleteNewPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  minLength={6}
                  required
                  placeholder="Min. 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isUpdatingPassword}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                <Input
                  id="confirm-new-password"
                  type="password"
                  minLength={6}
                  required
                  placeholder="Repeat new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  disabled={isUpdatingPassword}
                />
              </div>
              <Button className="w-full h-10 font-semibold" type="submit" disabled={isUpdatingPassword}>
                {isUpdatingPassword ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <KeyRound className="mr-2 h-4 w-4" /> Save Password &amp; Continue
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background p-4">
      <Button variant="ghost" className="absolute top-4 left-4" asChild>
        <Link href="/">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Link>
      </Button>

      <Card className="w-full max-w-md border">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center pb-1">
            <BrandLogo
              size="lg"
              customName={
                university.name !== DEFAULT_UNIVERSITY_META.name
                  ? university.shortName || university.name
                  : undefined
              }
              customLogoUrl={university.logoUrl}
            />
          </div>
          <CardTitle className="text-2xl font-headline font-bold tracking-tight">
            Sign in to {university.shortName || university.name || 'Campora OS'}
          </CardTitle>
          <CardDescription>
            Sign in directly with Google / College SSO, or use Email &amp; Password with 6-digit OTP verification.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">

          {/* Option 1 (Top): College SSO / Google (no OTP required) */}
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full h-11 font-medium"
              type="button"
              onClick={handleCollegeSSO}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="mr-2 h-4 w-4" />
              )}
              {matchedSSO ? `Continue with ${matchedSSO.providerName}` : 'Continue with College SSO (Google)'}
            </Button>
            <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5 text-center">
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
              {matchedSSO
                ? `Detected ${getSSOProviderLabel(matchedSSO)} for @${matchedSSO.domain} — instant sign-in, no email OTP needed.`
                : `Instant sign-in with Google / College SSO — no email OTP required.`}
            </p>
          </div>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t" />
            <span className="mx-3 shrink-0 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Or Email &amp; Password
            </span>
            <div className="flex-grow border-t" />
          </div>

          {/* Option 2: Email & Password (Verification Link + 6-Digit OTP) */}
          <form onSubmit={handleEmailLogin} className="space-y-4">
            {emailUnavailableReason && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
                <div className="flex items-start gap-2 font-medium text-amber-800 dark:text-amber-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{emailUnavailableReason}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email / Institutional ID</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder={`name@${university.domain || 'university.edu'}`}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <Button className="w-full h-10 font-semibold" type="submit" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" /> Continue with Email &amp; OTP
                </>
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t bg-muted/30 p-5 rounded-b-lg">
          <div className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="font-semibold text-primary hover:underline">
              Create an Account
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}