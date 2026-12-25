'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Edit,
  KeyRound,
  Mail,
  PlusCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  type DocumentData,
  query,
  serverTimestamp,
  setDoc,
  type UpdateData,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AppHeader } from '@/components/layout/header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import {
  ALL_USER_ROLES,
  getDashboardPathForRole,
  normalizeEmail,
  sanitizeEmailKey,
} from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';
import { provisionAuthAccountClient } from '@/lib/firebase/provision-user';
import { recordDemoEmail } from '@/lib/services/notifications';
import type { RoleAssignment, User } from '@/types/campus';

type ManagedUserRow = {
  id: string;
  source: 'user' | 'assignment';
  name: string;
  email: string;
  role: User['role'];
  status: User['status'];
  universityId: string;
  societyName?: string;
  isPreAssigned?: boolean;
};

type ProvisionedCredentialsSummary = {
  name: string;
  email: string;
  role: User['role'];
  temporaryPassword: string | null;
  accountStatus: 'created' | 'existing' | 'provider_disabled' | 'error';
  providerNote: string | null;
  welcomeEmailSent: boolean;
  welcomeEmailProvider: string | null;
  welcomeEmailError: string | null;
  welcomeEmailText: string;
  mailtoHref: string;
  firebaseResetSent: boolean;
  firebaseResetError: string | null;
};

export function UserManagementView() {
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const { profile, universityId, university, isSuperAdmin } = useActiveCampus();

  const backHref = getDashboardPathForRole(profile?.role || 'Admin');

  const assignableRoles = useMemo(
    () => (isSuperAdmin ? ALL_USER_ROLES : ALL_USER_ROLES.filter((r) => r !== 'SuperAdmin')),
    [isSuperAdmin]
  );

  const usersQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, 'users'), where('universityId', '==', universityId));
  }, [firestore, authUser, universityId]);

  const assignmentsQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return collection(firestore, `universities/${universityId}/roleAssignments`);
  }, [firestore, authUser, universityId]);

  const { data: userList, isLoading: isUsersLoading } = useCollection<User>(usersQuery);
  const { data: assignmentList, isLoading: isAssignmentsLoading } =
    useCollection<RoleAssignment>(assignmentsQuery);

  const isLoading = isUsersLoading || isAssignmentsLoading;

  const managedRows = useMemo<ManagedUserRow[]>(() => {
    const rows: ManagedUserRow[] = [];
    const seenEmails = new Set<string>();

    (userList || []).forEach((u) => {
      const norm = normalizeEmail(u.email);
      if (norm) seenEmails.add(norm);
      rows.push({
        id: u.id,
        source: 'user',
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        universityId,
        societyName: u.societyName,
      });
    });

    (assignmentList || []).forEach((a) => {
      const norm = normalizeEmail(a.email);
      if (!norm || seenEmails.has(norm)) return;
      rows.push({
        id: a.id || sanitizeEmailKey(norm),
        source: 'assignment',
        name: a.name,
        email: a.email,
        role: a.role,
        status: a.status,
        universityId,
        societyName: a.societyName,
        isPreAssigned: true,
      });
    });

    return rows;
  }, [userList, assignmentList, universityId]);

  const [isNewUserDialogOpen, setIsNewUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUserRow | null>(null);
  const [userToDelete, setUserToDelete] = useState<ManagedUserRow | null>(null);
  const [newUserRole, setNewUserRole] = useState<User['role'] | ''>('');
  const [editingUserRole, setEditingUserRole] = useState<User['role'] | ''>('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [editingUserPassword, setEditingUserPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingEmailFor, setSendingEmailFor] = useState<string | null>(null);
  const [provisionSummary, setProvisionSummary] =
    useState<ProvisionedCredentialsSummary | null>(null);

  const generateTemporaryPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    const array = new Uint32Array(12);
    window.crypto.getRandomValues(array);
    return Array.from(array, (x) => chars[x % chars.length]).join('');
  };

  const copyText = async (value: string, label = 'Copied to clipboard.') => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast({ title: 'Copied', description: label });
    } catch {
      toast({ title: 'Copy Failed', description: 'Select and copy the text manually.' });
    }
  };

  const buildWelcomeEmailContent = (params: {
    email: string;
    name: string;
    role: User['role'];
    temporaryPassword: string | null;
  }) => {
    const loginUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login';
    const subject = `Account Ready: ${params.name} (${university.name})`;
    const textBody = [
      `Hello ${params.name},`,
      '',
      `Your ${university.name} account is approved and ready on Campora OS.`,
      '',
      `Email: ${params.email}`,
      `Assigned Role: ${params.role}`,
      params.temporaryPassword ? `Temporary Password: ${params.temporaryPassword}` : '',
      '',
      `Log in at: ${loginUrl}`,
      params.temporaryPassword
        ? 'Sign in with your email and temporary password above, enter the temporary 6-digit OTP shown on screen, then set your personal password.'
        : 'Sign in directly with Google / College SSO (no OTP required).',
    ]
      .filter(Boolean)
      .join('\n');

    const htmlBody = `
      <div style="font-family:Inter,system-ui,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1D2C4F;">
        <h2 style="margin:0 0 8px;">Account Ready: ${params.name}</h2>
        <p style="margin:0 0 16px;color:#475569;">Your ${university.name} account is approved and ready on Campora OS.</p>
        <div style="background:#F5F8FF;border:1px solid #CCDBFF;border-radius:10px;padding:16px;margin:16px 0;">
          <p style="margin:6px 0;"><strong>Email:</strong> ${params.email}</p>
          <p style="margin:6px 0;"><strong>Assigned Role:</strong> ${params.role}</p>
          ${
            params.temporaryPassword
              ? `<p style="margin:6px 0;"><strong>Temporary Password:</strong> <code style="background:#FFFFFF;padding:2px 6px;border-radius:4px;border:1px solid #CBD5E1;">${params.temporaryPassword}</code></p>`
              : ''
          }
        </div>
        <p style="margin:18px 0;">
          <a href="${loginUrl}" style="display:inline-block;background:#004DFF;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;">Log in to Campora OS</a>
        </p>
        <p style="font-size:13px;color:#475569;">Open <a href="${loginUrl}">${loginUrl}</a>, sign in with your temporary password and the temporary 6-digit OTP shown on screen, then set your personal password.</p>
      </div>
    `;

    const mailtoHref = `mailto:${encodeURIComponent(params.email)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(textBody)}`;

    return { subject, textBody, htmlBody, mailtoHref };
  };

  const sendWelcomeEmailViaServer = async (params: {
    email: string;
    name: string;
    role: User['role'];
    temporaryPassword: string | null;
  }) => {
    const content = buildWelcomeEmailContent(params);
    try {
      const res = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: params.email,
          subject: content.subject,
          text: content.textBody,
          html: content.htmlBody,
        }),
      });
      const data = await res.json().catch(() => null);
      return {
        sent: Boolean(res.ok && data?.delivered && data?.emailConfigured),
        provider: (data?.provider as string | undefined) || null,
        error: !res.ok ? (data?.error as string | undefined) || 'Email delivery failed.' : null,
        content,
      };
    } catch {
      return {
        sent: false,
        provider: null,
        error: 'Unable to reach email service.',
        content,
      };
    }
  };

  const sendFirebaseReset = async (targetEmail: string) => {
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      return { sent: true, error: null as string | null };
    } catch (err: any) {
      const msg =
        err?.code === 'auth/operation-not-allowed'
          ? 'Enable Email/Password in Firebase Console → Authentication → Sign-in method to allow Firebase password-reset emails.'
          : err?.message || 'Firebase password reset email could not be sent.';
      return { sent: false, error: msg };
    }
  };

  const logOnboardingOutboxEmail = (params: {
    email: string;
    subject: string;
    textBody: string;
    mode: 'live' | 'demo';
  }) => {
    recordDemoEmail({
      id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      to: params.email,
      from: `${university.shortName || university.name} <noreply@${university.domain || 'camporaos.edu'}>`,
      subject: params.subject,
      body: params.textBody,
      mode: params.mode,
      createdAt: new Date().toISOString(),
    });
  };

  const handleAddUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = (form.elements.namedItem('name') as HTMLInputElement).value.trim();
    const rawEmail = (form.elements.namedItem('email') as HTMLInputElement).value;
    const normalizedEmail = normalizeEmail(rawEmail);
    const emailKey = sanitizeEmailKey(normalizedEmail);
    const role = newUserRole as User['role'];
    const societyName =
      role === 'Society Head'
        ? (form.elements.namedItem('societyName') as HTMLInputElement)?.value.trim()
        : undefined;
    const trimmedTempPassword = newUserPassword.trim();

    if (!name || !normalizedEmail || !emailKey || !role) {
      toast({
        title: 'Missing Information',
        description: 'Please enter a full name, valid email, and select a role.',
        variant: 'destructive',
      });
      return;
    }

    if (role === 'Society Head' && !societyName) {
      toast({
        title: 'Society Name Required',
        description: 'Please enter the society or club name for this Society Head.',
        variant: 'destructive',
      });
      return;
    }

    if (trimmedTempPassword && trimmedTempPassword.length < 6) {
      toast({
        title: 'Password Too Short',
        description: 'Temporary password must be at least 6 characters.',
        variant: 'destructive',
      });
      return;
    }

    const effectiveTempPassword = trimmedTempPassword || generateTemporaryPassword();

    setIsSubmitting(true);
    try {
      // 1. Save role assignment in Firestore first
      const assignmentPayload: Record<string, unknown> = {
        email: normalizedEmail,
        emailKey,
        name,
        role,
        status: 'Active',
        universityId,
        mustChangePassword: true,
        updatedAt: serverTimestamp(),
      };
      if (societyName) assignmentPayload.societyName = societyName;

      await setDoc(
        doc(firestore, `universities/${universityId}/roleAssignments`, emailKey),
        assignmentPayload
      );

      // 2. Create Auth user via isolated secondary client app (no server IAM needed, admin stays signed in)
      const authProvision = await provisionAuthAccountClient({
        email: normalizedEmail,
        name,
        temporaryPassword: effectiveTempPassword,
      });

      if (authProvision.status === 'created') {
        await setDoc(doc(firestore, 'users', authProvision.uid), {
          name,
          email: normalizedEmail,
          emailKey,
          authMethod: 'email',
          ssoProvider: '',
          role,
          status: 'Active',
          mustChangePassword: true,
          ...(societyName ? { societyName } : {}),
          universityId,
          avatar: '',
        });
      } else if (authProvision.status === 'existing') {
        const existingProfile = (userList || []).find(
          (u) => normalizeEmail(u.email) === normalizedEmail
        );
        if (existingProfile?.id) {
          await updateDoc(doc(firestore, 'users', existingProfile.id), {
            name,
            role,
            status: 'Active',
            universityId,
            societyName: societyName ? societyName : deleteField(),
          }).catch(() => {});
        }
      }

      // 3. Send the Account Ready welcome email (with role, temporary password & /login instructions)
      const serverEmail = await sendWelcomeEmailViaServer({
        email: normalizedEmail,
        name,
        role,
        temporaryPassword: authProvision.temporaryPassword,
      });

      // Only send Firebase password-reset email for EXISTING accounts (not brand-new ones with a temp password)
      let firebaseReset = { sent: false, error: null as string | null };
      if (authProvision.status === 'existing' && !serverEmail.sent) {
        firebaseReset = await sendFirebaseReset(normalizedEmail);
      }

      logOnboardingOutboxEmail({
        email: normalizedEmail,
        subject: serverEmail.content.subject,
        textBody: serverEmail.content.textBody,
        mode: serverEmail.sent ? 'live' : 'demo',
      });

      setProvisionSummary({
        name,
        email: normalizedEmail,
        role,
        temporaryPassword: authProvision.temporaryPassword,
        accountStatus: authProvision.status,
        providerNote: authProvision.error,
        welcomeEmailSent: serverEmail.sent,
        welcomeEmailProvider: serverEmail.provider,
        welcomeEmailError: serverEmail.error,
        welcomeEmailText: serverEmail.content.textBody,
        mailtoHref: serverEmail.content.mailtoHref,
        firebaseResetSent: firebaseReset.sent,
        firebaseResetError: firebaseReset.error,
      });

      toast({
        title: authProvision.status === 'provider_disabled' ? 'Role Saved (Email Auth Disabled)' : 'Account Ready',
        description: serverEmail.sent
          ? `Account Ready welcome email sent to ${normalizedEmail}.`
          : authProvision.status === 'created'
          ? `Account created with a temporary password for ${normalizedEmail}. Share or send the welcome message below.`
          : firebaseReset.sent
          ? `Role updated for ${normalizedEmail} and password reset email sent.`
          : `Role assigned to ${normalizedEmail}. See setup details in the summary dialog.`,
      });

      setIsNewUserDialogOpen(false);
      setNewUserRole('');
      setNewUserPassword('');
      form.reset();
    } catch (error: any) {
      console.error('Failed to add user:', error);
      toast({
        title: 'Error Adding User',
        description: error?.message || 'Unable to save user role in Firestore.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingUser || !editingUser.id) return;

    const form = e.currentTarget;
    const role = editingUserRole as User['role'];
    const updatedName = (form.elements.namedItem('edit-name') as HTMLInputElement).value.trim();
    const rawUpdatedEmail = (form.elements.namedItem('edit-email') as HTMLInputElement).value;
    const updatedEmail = normalizeEmail(rawUpdatedEmail);
    const newEmailKey = sanitizeEmailKey(updatedEmail);
    const oldEmailKey = sanitizeEmailKey(editingUser.email);
    const societyNameInput =
      role === 'Society Head'
        ? (form.elements.namedItem('societyName') as HTMLInputElement)?.value.trim()
        : '';
    const trimmedPassword = editingUserPassword.trim();

    if (!updatedName || !updatedEmail || !role) {
      toast({
        title: 'Missing Information',
        description: 'Name, email, and role are required.',
        variant: 'destructive',
      });
      return;
    }

    if (trimmedPassword && trimmedPassword.length < 6) {
      toast({
        title: 'Password Too Short',
        description: 'Temporary password must be at least 6 characters.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const assignmentPayload: Record<string, unknown> = {
        email: updatedEmail,
        emailKey: newEmailKey,
        name: updatedName,
        role,
        status: editingUser.status || 'Active',
        universityId,
        updatedAt: serverTimestamp(),
      };
      if (role === 'Society Head' && societyNameInput) {
        assignmentPayload.societyName = societyNameInput;
      }

      if (newEmailKey) {
        await setDoc(
          doc(firestore, `universities/${universityId}/roleAssignments`, newEmailKey),
          assignmentPayload
        );
      }
      if (oldEmailKey && oldEmailKey !== newEmailKey) {
        await deleteDoc(
          doc(firestore, `universities/${universityId}/roleAssignments`, oldEmailKey)
        ).catch(() => {});
      }

      if (editingUser.source === 'user') {
        const updatedData: UpdateData<DocumentData> = {
          name: updatedName,
          email: updatedEmail,
          emailKey: newEmailKey,
          role,
          universityId,
          societyName:
            role === 'Society Head' && societyNameInput ? societyNameInput : deleteField(),
        };
        await updateDoc(doc(firestore, 'users', editingUser.id), updatedData);
      } else {
        const matchedUser = (userList || []).find(
          (u) => normalizeEmail(u.email) === updatedEmail
        );
        if (matchedUser?.id) {
          await updateDoc(doc(firestore, 'users', matchedUser.id), {
            name: updatedName,
            email: updatedEmail,
            emailKey: newEmailKey,
            role,
            universityId,
            societyName:
              role === 'Society Head' && societyNameInput ? societyNameInput : deleteField(),
          });
        }
      }

      if (trimmedPassword) {
        const authProvision = await provisionAuthAccountClient({
          email: updatedEmail,
          name: updatedName,
          temporaryPassword: trimmedPassword,
        });

        if (authProvision.status === 'created') {
          await setDoc(doc(firestore, 'users', authProvision.uid), {
            name: updatedName,
            email: updatedEmail,
            emailKey: newEmailKey,
            authMethod: 'email',
            ssoProvider: '',
            role,
            status: editingUser.status || 'Active',
            mustChangePassword: true,
            ...(role === 'Society Head' && societyNameInput ? { societyName: societyNameInput } : {}),
            universityId,
            avatar: '',
          });
        }

        const serverEmail = await sendWelcomeEmailViaServer({
          email: updatedEmail,
          name: updatedName,
          role,
          temporaryPassword: authProvision.temporaryPassword,
        });

        let firebaseReset = { sent: false, error: null as string | null };
        if (authProvision.status === 'existing' && !serverEmail.sent) {
          firebaseReset = await sendFirebaseReset(updatedEmail);
        }

        logOnboardingOutboxEmail({
          email: updatedEmail,
          subject: serverEmail.content.subject,
          textBody: serverEmail.content.textBody,
          mode: serverEmail.sent ? 'live' : 'demo',
        });

        setProvisionSummary({
          name: updatedName,
          email: updatedEmail,
          role,
          temporaryPassword: authProvision.temporaryPassword,
          accountStatus: authProvision.status,
          providerNote:
            authProvision.status === 'existing'
              ? 'This email already has a Firebase account. A password-reset link was sent so they can set a new password.'
              : authProvision.error,
          welcomeEmailSent: serverEmail.sent,
          welcomeEmailProvider: serverEmail.provider,
          welcomeEmailError: serverEmail.error,
          welcomeEmailText: serverEmail.content.textBody,
          mailtoHref: serverEmail.content.mailtoHref,
          firebaseResetSent: firebaseReset.sent,
          firebaseResetError: firebaseReset.error,
        });
      }

      if (authUser && editingUser.id === authUser.uid) {
        localStorage.setItem('userRole', role);
        localStorage.setItem('userName', updatedName);
        localStorage.setItem('userEmail', updatedEmail);
        localStorage.setItem('userUniversityId', universityId);
        if (role === 'Society Head' && societyNameInput) {
          localStorage.setItem('userSociety', societyNameInput);
        } else {
          localStorage.removeItem('userSociety');
        }
        window.dispatchEvent(new Event('storage'));
      }

      toast({
        title: trimmedPassword ? 'User & Password Setup Updated' : 'User Updated',
        description: `${updatedName}'s role and details have been saved.`,
      });
      setEditingUser(null);
      setEditingUserRole('');
      setEditingUserPassword('');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to update user.';
      console.error('Failed to update user:', error);
      toast({ title: 'Error Updating User', description: message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendRowPasswordEmail = async (u: ManagedUserRow) => {
    setSendingEmailFor(u.email);
    try {
      const normalized = normalizeEmail(u.email);
      const emailKey = sanitizeEmailKey(normalized);

      if (u.isPreAssigned) {
        const tempPass = generateTemporaryPassword();
        const authProvision = await provisionAuthAccountClient({
          email: normalized,
          name: u.name,
          temporaryPassword: tempPass,
        });

        if (authProvision.status === 'created') {
          await setDoc(doc(firestore, 'users', authProvision.uid), {
            name: u.name,
            email: normalized,
            emailKey,
            authMethod: 'email',
            ssoProvider: '',
            role: u.role,
            status: u.status || 'Active',
            mustChangePassword: true,
            ...(u.societyName ? { societyName: u.societyName } : {}),
            universityId,
            avatar: '',
          });
        }

        const serverEmail = await sendWelcomeEmailViaServer({
          email: normalized,
          name: u.name,
          role: u.role,
          temporaryPassword: authProvision.temporaryPassword,
        });

        let firebaseReset = { sent: false, error: null as string | null };
        if (authProvision.status === 'existing' && !serverEmail.sent) {
          firebaseReset = await sendFirebaseReset(normalized);
        }

        logOnboardingOutboxEmail({
          email: normalized,
          subject: serverEmail.content.subject,
          textBody: serverEmail.content.textBody,
          mode: serverEmail.sent ? 'live' : 'demo',
        });

        setProvisionSummary({
          name: u.name,
          email: normalized,
          role: u.role,
          temporaryPassword: authProvision.temporaryPassword,
          accountStatus: authProvision.status,
          providerNote: authProvision.error,
          welcomeEmailSent: serverEmail.sent,
          welcomeEmailProvider: serverEmail.provider,
          welcomeEmailError: serverEmail.error,
          welcomeEmailText: serverEmail.content.textBody,
          mailtoHref: serverEmail.content.mailtoHref,
          firebaseResetSent: firebaseReset.sent,
          firebaseResetError: firebaseReset.error,
        });
        return;
      }

      const result = await sendFirebaseReset(normalized);
      if (result.sent) {
        toast({
          title: 'Password Reset Email Sent',
          description: `Sent a password reset link to ${normalized} via Firebase Auth. Check Inbox and Spam/Promotions.`,
        });
      } else {
        toast({
          title: 'Could Not Send Reset Email',
          description: result.error || 'Enable Email/Password in Firebase Console → Authentication → Sign-in method.',
          variant: 'destructive',
        });
      }
    } finally {
      setSendingEmailFor(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete || !userToDelete.id) return;
    try {
      const emailKey = sanitizeEmailKey(userToDelete.email);
      if (userToDelete.source === 'user') {
        await deleteDoc(doc(firestore, 'users', userToDelete.id));
        if (emailKey) {
          await deleteDoc(
            doc(firestore, `universities/${universityId}/roleAssignments`, emailKey)
          ).catch(() => {});
        }
      } else {
        await deleteDoc(
          doc(firestore, `universities/${universityId}/roleAssignments`, userToDelete.id)
        );
      }

      toast({
        title: 'User Removed',
        description: `${userToDelete.name} has been removed.`,
        variant: 'destructive',
      });
      setUserToDelete(null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to delete user.';
      console.error('Failed to delete user:', error);
      toast({ title: 'Error Deleting User', description: message, variant: 'destructive' });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background overflow-auto">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Dashboard</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-xl md:text-2xl font-semibold">User &amp; Role Management</h1>
            <p className="text-xs text-muted-foreground">
              Manage students, faculty, team leads, and administrators for {university.name}.
            </p>
          </div>
        </div>
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Members in {university.name}</CardTitle>
              <CardDescription>
                Assign faculty, club heads, team members, or admins by email, issue temporary passwords, and send password setup links.
              </CardDescription>
            </div>
            <Dialog
              open={isNewUserDialogOpen}
              onOpenChange={(open) => {
                setIsNewUserDialogOpen(open);
                if (!open) {
                  setNewUserPassword('');
                  setNewUserRole('');
                }
              }}
            >
              <DialogTrigger asChild>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Assign User Role
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Assign Role &amp; Create Account</DialogTitle>
                  <DialogDescription>
                    Creates a campus account for {university.name}, generates a temporary password if left blank, and prepares their Account Ready welcome email.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddUser} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" name="name" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Select
                      name="role"
                      value={newUserRole}
                      onValueChange={(value) => setNewUserRole(value as User['role'])}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {assignableRoles.map((role) => (
                          <SelectItem key={role} value={role}>
                            {role}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {newUserRole === 'Society Head' && (
                    <div className="space-y-2">
                      <Label htmlFor="societyName">Society Name</Label>
                      <Input
                        id="societyName"
                        name="societyName"
                        required
                        placeholder="e.g. Google Developer Group"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="temp-password" className="flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5 text-primary" />
                      Temporary Password (Auto-generated if blank)
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="temp-password"
                        type="text"
                        placeholder="Leave blank to auto-generate or enter min. 6 chars"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        disabled={isSubmitting}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        title="Generate Temporary Password"
                        onClick={() => setNewUserPassword(generateTemporaryPassword())}
                        disabled={isSubmitting}
                      >
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        title="Copy Password"
                        onClick={() => copyText(newUserPassword, 'Temporary password copied.')}
                        disabled={!newUserPassword}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      The user can log in immediately at /login with this temporary password and will be prompted to create a new personal password.
                    </p>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" variant="outline" disabled={isSubmitting}>
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? 'Provisioning...' : 'Create Account & Send Setup'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center">
                      Loading users...
                    </TableCell>
                  </TableRow>
                )}
                {!isLoading &&
                  managedRows.map((u) => (
                    <TableRow key={`${u.source}-${u.id}`}>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start">
                          <Badge variant="secondary">{u.role}</Badge>
                          {u.role === 'Society Head' && u.societyName && (
                            <span className="text-xs text-muted-foreground mt-1">
                              {u.societyName}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <Badge
                            variant={
                              u.status === 'Active'
                                ? 'default'
                                : u.status === 'Pending'
                                ? 'secondary'
                                : 'destructive'
                            }
                          >
                            {u.status}
                          </Badge>
                          {u.isPreAssigned && (
                            <span className="text-[11px] text-muted-foreground">
                              Awaiting first sign-in
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Send Password Setup / Reset Email"
                          disabled={sendingEmailFor === u.email}
                          onClick={() => handleSendRowPasswordEmail(u)}
                        >
                          <Mail className="h-4 w-4" />
                        </Button>
                        <Dialog
                          open={
                            !!editingUser &&
                            editingUser.id === u.id &&
                            editingUser.source === u.source
                          }
                          onOpenChange={(isOpen) => {
                            if (!isOpen) {
                              setEditingUser(null);
                              setEditingUserRole('');
                              setEditingUserPassword('');
                            }
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingUser(u);
                                setEditingUserRole(u.role);
                                setEditingUserPassword('');
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit User: {editingUser?.name}</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleUpdateUser} className="space-y-4">
                              <div className="space-y-2">
                                <Label htmlFor="edit-name">Full Name</Label>
                                <Input
                                  id="edit-name"
                                  name="edit-name"
                                  defaultValue={editingUser?.name}
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="edit-email">Email</Label>
                                <Input
                                  id="edit-email"
                                  name="edit-email"
                                  type="email"
                                  defaultValue={editingUser?.email}
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="edit-role">Role</Label>
                                <Select
                                  name="edit-role"
                                  value={editingUserRole}
                                  onValueChange={(value) => setEditingUserRole(value as User['role'])}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a role" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {assignableRoles.map((r) => (
                                      <SelectItem key={r} value={r}>
                                        {r}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              {editingUserRole === 'Society Head' && (
                                <div className="space-y-2">
                                  <Label htmlFor="societyName">Society Name</Label>
                                  <Input
                                    id="societyName"
                                    name="societyName"
                                    defaultValue={editingUser?.societyName || ''}
                                    required
                                  />
                                </div>
                              )}
                              <div className="space-y-2">
                                <Label
                                  htmlFor="edit-temp-password"
                                  className="flex items-center gap-1.5"
                                >
                                  <KeyRound className="h-3.5 w-3.5 text-primary" />
                                  Set / Reset Temporary Password (Optional)
                                </Label>
                                <div className="flex gap-2">
                                  <Input
                                    id="edit-temp-password"
                                    type="text"
                                    placeholder="Leave blank to keep existing login"
                                    value={editingUserPassword}
                                    onChange={(e) => setEditingUserPassword(e.target.value)}
                                    disabled={isSubmitting}
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    title="Generate Temporary Password"
                                    onClick={() =>
                                      setEditingUserPassword(generateTemporaryPassword())
                                    }
                                    disabled={isSubmitting}
                                  >
                                    <RefreshCw className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    title="Copy Password"
                                    onClick={() =>
                                      copyText(editingUserPassword, 'Temporary password copied.')
                                    }
                                    disabled={!editingUserPassword}
                                  >
                                    <Copy className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                              <DialogFooter>
                                <DialogClose asChild>
                                  <Button type="button" variant="outline" disabled={isSubmitting}>
                                    Cancel
                                  </Button>
                                </DialogClose>
                                <Button type="submit" disabled={isSubmitting}>
                                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                                </Button>
                              </DialogFooter>
                            </form>
                          </DialogContent>
                        </Dialog>
                        <Dialog
                          open={
                            !!userToDelete &&
                            userToDelete.id === u.id &&
                            userToDelete.source === u.source
                          }
                          onOpenChange={(isOpen) => !isOpen && setUserToDelete(null)}
                        >
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setUserToDelete(u)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Are you sure?</DialogTitle>
                              <DialogDescription>
                                This action cannot be undone. This will remove the{' '}
                                {u.isPreAssigned ? 'email role assignment' : 'user account record'}{' '}
                                for {u.name}.
                              </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                              <DialogClose asChild>
                                <Button variant="outline">Cancel</Button>
                              </DialogClose>
                              <Button variant="destructive" onClick={handleDeleteUser}>
                                Delete
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
            {!isLoading && !managedRows.length && (
              <p className="text-center py-4 text-sm text-muted-foreground">
                No users assigned to {university.name} yet.
              </p>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Credentials & Onboarding Email Summary Dialog */}
      <Dialog
        open={Boolean(provisionSummary)}
        onOpenChange={(open) => !open && setProvisionSummary(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Account Ready: {provisionSummary?.name}
            </DialogTitle>
            <DialogDescription>
              Share or test these credentials. On first Email &amp; Password login, the user will be prompted to create a new password.
            </DialogDescription>
          </DialogHeader>
          {provisionSummary && (
            <div className="space-y-4 text-sm">
              <div className="rounded-lg border p-3.5 space-y-2 bg-muted/30">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium font-mono text-xs">{provisionSummary.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Assigned Role</span>
                  <Badge variant="secondary">{provisionSummary.role}</Badge>
                </div>
                {provisionSummary.temporaryPassword && (
                  <div className="flex items-center justify-between gap-2 pt-1 border-t">
                    <span className="text-muted-foreground">Temporary Password</span>
                    <div className="flex items-center gap-1.5">
                      <code className="px-2 py-0.5 rounded bg-background border font-mono text-xs">
                        {provisionSummary.temporaryPassword}
                      </code>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() =>
                          copyText(
                            provisionSummary.temporaryPassword!,
                            'Temporary password copied.'
                          )
                        }
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {provisionSummary.providerNote && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                  {provisionSummary.providerNote}
                </div>
              )}

              <div className="rounded-lg border p-3 text-xs space-y-1.5">
                <p className="text-green-700 dark:text-green-300 font-medium">
                  Account is approved by default — no email verification link click is needed.
                </p>
                {provisionSummary.welcomeEmailSent ? (
                  <p className="text-green-700 dark:text-green-300 font-medium">
                    Account Ready welcome email (with temporary password &amp; /login link) was sent to{' '}
                    {provisionSummary.email}
                    {provisionSummary.welcomeEmailProvider
                      ? ` via ${provisionSummary.welcomeEmailProvider.toUpperCase()}`
                      : ''}
                    .
                  </p>
                ) : provisionSummary.firebaseResetSent ? (
                  <p className="text-green-700 dark:text-green-300 font-medium">
                    Password-reset email was sent to {provisionSummary.email} for their existing account.
                  </p>
                ) : (
                  <p className="text-muted-foreground">
                    A copy of the welcome credentials is saved in the header Demo Email Outbox — use{' '}
                    <span className="font-semibold text-foreground">Copy Welcome Email</span> below to share credentials.
                  </p>
                )}
                {provisionSummary.accountStatus === 'created' && (
                  <p className="text-muted-foreground">
                    The user can immediately log in at <code>/login</code> with their email, temporary password, and the temporary 6-digit OTP shown on screen, then set a personal password.
                  </p>
                )}
              </div>
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2">
            {provisionSummary && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    copyText(provisionSummary.welcomeEmailText, 'Full welcome email copied.')
                  }
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Welcome Email
                </Button>
                <Button type="button" variant="outline" asChild>
                  <a href={provisionSummary.mailtoHref}>
                    <Mail className="mr-2 h-4 w-4" />
                    Open in Mail App
                  </a>
                </Button>
              </>
            )}
            <Button type="button" onClick={() => setProvisionSummary(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
