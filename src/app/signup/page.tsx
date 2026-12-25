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
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { BrandLogo } from '@/components/brand-logo';
import { type SSOConfig, type University, type User } from '@/types/campus';
import {
  getDashboardPathForRole,
  normalizeEmail,
  sanitizeEmailKey,
} from '@/lib/auth/roles';
import {
  createSSOAuthProvider,
  findSSOConfigForEmail,
  getSSOProviderLabel,
} from '@/lib/auth/sso';
import { DEFAULT_UNIVERSITY_META } from '@/lib/campus/use-active-campus';
import { DEFAULT_UNIVERSITY_ID } from '@/lib/constants/campus';
import { useAuth, useFirestore } from '@/firebase';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

export default function SignupPage() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();

  const [university, setUniversity] = useState<University>(DEFAULT_UNIVERSITY_META);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ssoConfigs, setSsoConfigs] = useState<SSOConfig[]>([]);
  const [emailUnavailableReason, setEmailUnavailableReason] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
        console.error('Failed to load university signup metadata:', err);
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

  const handleRoleRedirect = (role: User['role']) => {
    router.replace(getDashboardPathForRole(role));
  };

  const ensureStudentUserDoc = async (
    uid: string,
    profileData: {
      name: string;
      email: string;
      authMethod: User['authMethod'];
      avatar?: string;
      ssoProvider?: string;
    }
  ) => {
    const userDocRef = doc(firestore, 'users', uid);
    const userDoc = await getDoc(userDocRef);
    const normalizedEmail = normalizeEmail(profileData.email);
    const emailKey = sanitizeEmailKey(normalizedEmail);

    if (!userDoc.exists()) {
      const newUser: Omit<User, 'id'> = {
        name: profileData.name || 'New Student',
        email: normalizedEmail,
        emailKey,
        authMethod: profileData.authMethod,
        ssoProvider: profileData.ssoProvider || '',
        role: 'Student',
        status: 'Active',
        universityId: DEFAULT_UNIVERSITY_ID,
        avatar: profileData.avatar || '',
      };
      await setDoc(userDocRef, newUser);
      localStorage.setItem('userRole', 'Student');
      localStorage.setItem('userName', newUser.name);
      localStorage.setItem('userEmail', newUser.email);
      localStorage.setItem('userUniversityId', DEFAULT_UNIVERSITY_ID);
      localStorage.removeItem('userSociety');
      return 'Student' as const;
    } else {
      const existing = userDoc.data() as User;
      if (existing.status !== 'Active') {
        await auth.signOut();
        throw new Error(`Your account status is "${existing.status}". Contact campus administration.`);
      }
      localStorage.setItem('userRole', existing.role);
      localStorage.setItem('userName', existing.name);
      localStorage.setItem('userEmail', existing.email);
      localStorage.setItem('userUniversityId', DEFAULT_UNIVERSITY_ID);
      if (existing.societyName) {
        localStorage.setItem('userSociety', existing.societyName);
      } else {
        localStorage.removeItem('userSociety');
      }
      return existing.role;
    }
  };

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailUnavailableReason(null);
    setIsLoading(true);
    try {
      const normalizedEmail = normalizeEmail(email);
      const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      const firebaseUser = userCredential.user;
      const trimmedName = name.trim();

      if (trimmedName) {
        await updateProfile(firebaseUser, { displayName: trimmedName }).catch(() => {});
      }

      const finalEmail = normalizeEmail(firebaseUser.email || normalizedEmail);
      const newUser: Omit<User, 'id'> = {
        name: trimmedName || 'New Student',
        email: finalEmail,
        emailKey: sanitizeEmailKey(finalEmail),
        authMethod: 'email',
        role: 'Student',
        status: 'Active',
        universityId: DEFAULT_UNIVERSITY_ID,
      };

      await setDoc(doc(firestore, 'users', firebaseUser.uid), newUser);

      toast({
        title: 'Account Approved & Created',
        description: `Registered under ${university.name}. Complete the temporary 6-digit OTP shown on screen to enter your dashboard.`,
      });
      router.replace('/login');
    } catch (error: any) {
      if (error?.code === 'auth/operation-not-allowed') {
        const msg =
          'Email/Password sign-up is not enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Use College SSO above.';
        setEmailUnavailableReason(msg);
        toast({
          title: 'Email Registration Not Enabled Yet',
          description: 'Enable Email/Password in Firebase Console or sign up with College SSO.',
        });
      } else {
        const msg =
          error?.code === 'auth/email-already-in-use'
            ? 'This email already has an account. Sign in at /login, or set a password in Profile after signing in.'
            : error?.code === 'auth/weak-password'
            ? 'Password must be at least 6 characters.'
            : error.message || 'An unexpected error occurred.';
        toast({
          title: 'Signup Failed',
          description: msg,
          variant: 'destructive',
        });
      }
      setIsLoading(false);
    }
  };

  const handleCollegeSSOSignup = async () => {
    if (isLoading) return;
    const trimmedEmail = normalizeEmail(email);
    const trimmedName = name.trim();

    if (!matchedSSO) {
      setIsLoading(true);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
        ...(trimmedEmail ? { login_hint: trimmedEmail } : {}),
      });
      try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const role = await ensureStudentUserDoc(user.uid, {
          name: trimmedName || user.displayName || trimmedEmail.split('@')[0] || 'New Student',
          email: user.email || trimmedEmail,
          authMethod: 'sso',
          ssoProvider: `${university.shortName || university.name} SSO`,
          avatar: user.photoURL || '',
        });
        toast({
          title: 'Welcome to Campora OS',
          description: `Your Student account for ${university.name} is ready.`,
        });
        handleRoleRedirect(role);
      } catch (error: any) {
        setIsLoading(false);
        if (error.code !== 'auth/popup-closed-by-user') {
          toast({ title: 'College SSO Failed', description: error.message, variant: 'destructive' });
        }
      }
      return;
    }

    setIsLoading(true);
    try {
      const { provider, authMethod } = createSSOAuthProvider(matchedSSO, trimmedEmail);
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const role = await ensureStudentUserDoc(user.uid, {
        name: trimmedName || user.displayName || trimmedEmail.split('@')[0] || 'New Student',
        email: user.email || trimmedEmail,
        authMethod,
        ssoProvider: matchedSSO.providerName,
        avatar: user.photoURL || '',
      });
      toast({ title: 'Welcome to Campora OS', description: 'Student College SSO profile created.' });
      handleRoleRedirect(role);
    } catch (error: any) {
      if (error.code === 'auth/operation-not-allowed' || error.code === 'auth/invalid-provider-id') {
        const msg = `${matchedSSO.providerName} requires that provider to be enabled in Firebase Console → Authentication → Sign-in method.`;
        setEmailUnavailableReason(msg);
        toast({ title: 'Provider Not Enabled in Firebase Console', description: msg });
      } else if (error.code !== 'auth/popup-closed-by-user') {
        toast({ title: 'SSO Sign-Up Failed', description: error.message, variant: 'destructive' });
      }
      setIsLoading(false);
    }
  };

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
          <CardTitle className="text-2xl font-headline font-bold">Student Sign Up</CardTitle>
          <CardDescription>
            Create your {university.shortName || university.name} Student account with College SSO or Email Registration. Staff &amp; admin roles are assigned by an administrator.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Option 1 (Top): College SSO */}
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full h-11 font-medium"
              type="button"
              onClick={handleCollegeSSOSignup}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="mr-2 h-4 w-4" />
              )}
              {matchedSSO
                ? `Sign up with ${matchedSSO.providerName}`
                : 'Sign up with College SSO'}
            </Button>
            <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5 text-center">
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
              {matchedSSO
                ? `Detected ${getSSOProviderLabel(matchedSSO)} for @${matchedSSO.domain}`
                : `Auto-detects Google, Microsoft, or Custom SSO for ${university.name}.`}
            </p>
          </div>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t" />
            <span className="mx-3 shrink-0 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Or Email Registration
            </span>
            <div className="flex-grow border-t" />
          </div>

          {/* Option 2: Email Registration (Full name, email, password only) */}
          <form onSubmit={handleEmailSignup} className="space-y-3.5">
            {emailUnavailableReason && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
                <div className="flex items-start gap-2 font-medium text-amber-800 dark:text-amber-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{emailUnavailableReason}</span>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                placeholder="Alex Johnson"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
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

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Min. 6 characters"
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
                  <Mail className="mr-2 h-4 w-4" /> Create Account
                </>
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t bg-muted/30 p-5 rounded-b-lg">
          <div className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Sign In
            </Link>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}