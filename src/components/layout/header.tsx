'use client';

import {
  Bell,
  Menu,
  Check,
  ShieldAlert,
  BellRing,
  ExternalLink,
  CheckCheck,
  Mail,
  Trash2,
} from 'lucide-react';
import { BrandLogo, CamporaMark } from '@/components/brand-logo';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '../theme-toggle';
import { RoleNav, RoleMobileNav } from '@/components/navigation/role-nav';
import { useAuth, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import {
  arrayUnion,
  collection,
  doc,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  type Announcement,
  type AppNotification,
} from '@/types/campus';
import { formatDistanceToNow } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';
import {
  clearDemoEmails,
  getDemoEmails,
  requestBrowserPushPermission,
  type DemoEmailEntry,
} from '@/lib/services/notifications';
import { useToast } from '@/hooks/use-toast';
import { getDashboardPathForRole, getProfilePathForRole, getSupportPathForRole } from '@/lib/auth/roles';
import { clearOtpVerifiedInMemory, isEmailLoginOtpVerified } from '@/lib/auth/otp-client';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function AppHeader() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const {
    profile,
    universityId,
    university,
    isLoading,
  } = useActiveCampus();

  const [pushStatus, setPushStatus] = useState<string>('default');
  const [demoEmails, setDemoEmails] = useState<DemoEmailEntry[]>([]);
  const [emailOutboxOpen, setEmailOutboxOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPushStatus(Notification.permission);
    }
    setDemoEmails(getDemoEmails());

    const handleDemoEmail = () => {
      setDemoEmails(getDemoEmails());
    };
    const handleDemoPush = (evt: Event) => {
      const detail = (evt as CustomEvent<{ title?: string; body?: string }>).detail;
      if (detail?.title) {
        toast({
          title: `Push Alert (Demo): ${detail.title}`,
          description: detail.body || '',
        });
      }
    };

    window.addEventListener('campora-demo-email', handleDemoEmail);
    window.addEventListener('campora-demo-push', handleDemoPush);
    return () => {
      window.removeEventListener('campora-demo-email', handleDemoEmail);
      window.removeEventListener('campora-demo-push', handleDemoPush);
    };
  }, [toast]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    isEmailLoginOtpVerified(user)
      .then((status) => {
        if (cancelled) return;
        if (status.requiresVerificationLink || status.requiresOtp) {
          router.replace('/login');
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, router]);

  const notificationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/notifications`),
      where('userId', '==', user.uid)
    );
  }, [firestore, user, universityId]);
  const { data: rawNotifications } = useCollection<AppNotification>(notificationsQuery);

  const notifications = useMemo(() => {
    if (!rawNotifications) return [];
    return [...rawNotifications]
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      .slice(0, 15);
  }, [rawNotifications]);

  const emergencyQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/announcements`),
      where('category', 'in', ['Emergency', 'Urgent'])
    );
  }, [firestore, user, universityId]);
  const { data: rawUrgentAnnouncements } = useCollection<Announcement>(emergencyQuery);

  const urgentAnnouncements = useMemo(() => {
    if (!rawUrgentAnnouncements) return [];
    return [...rawUrgentAnnouncements]
      .sort((a, b) => (b.date?.toMillis?.() || 0) - (a.date?.toMillis?.() || 0))
      .slice(0, 3);
  }, [rawUrgentAnnouncements]);

  const activeEmergency = urgentAnnouncements.find((ann) => {
    const notExpired = !ann.expiresAt || ann.expiresAt.toDate() > new Date();
    const isAcked = user ? ann.acknowledgedBy?.includes(user.uid) : false;
    return notExpired && !isAcked;
  });

  const unreadCount = notifications?.filter((n) => !n.read).length || 0;

  const handleLogout = async () => {
    try {
      clearOtpVerifiedInMemory();
      await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      }).catch(() => {});
      await auth.signOut();
      localStorage.clear();
      sessionStorage.clear();
      window.dispatchEvent(new Event('storage'));
      router.push('/');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const handleMarkRead = async (notif: AppNotification) => {
    if (!notif.id || notif.read) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/notifications`, notif.id), {
        read: true,
      });
    } catch (error) {
      console.error('Failed to mark notification read:', error);
    }
  };

  const handleMarkAllRead = async () => {
    if (!notifications || unreadCount === 0) return;
    try {
      const batch = writeBatch(firestore);
      notifications
        .filter((n) => !n.read && n.id)
        .forEach((n) => {
          batch.update(doc(firestore, `universities/${universityId}/notifications`, n.id!), {
            read: true,
          });
        });
      await batch.commit();
    } catch (error) {
      console.error('Failed to mark all notifications read:', error);
    }
  };

  const handleEnablePush = async () => {
    const res = await requestBrowserPushPermission();
    setPushStatus(res);
    if (res === 'granted') {
      toast({ title: 'Push Alerts Enabled', description: 'You will receive browser alerts for urgent notices and event reminders.' });
    } else {
      localStorage.setItem('campora_demo_push', 'enabled');
      toast({
        title: 'In-App Demo Push Active',
        description: 'Alerts will appear as in-app banners while browser desktop push is unavailable in preview.',
      });
    }
  };

  const handleAcknowledgeEmergency = async (annId?: string) => {
    if (!annId || !user) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/announcements`, annId), {
        acknowledgedBy: arrayUnion(user.uid),
        readBy: arrayUnion(user.uid),
      });
      toast({ title: 'Alert Acknowledged', description: 'Your safety acknowledgment has been recorded.' });
    } catch (error) {
      console.error('Failed to acknowledge emergency alert:', error);
    }
  };

  const getDashboardLink = () => getDashboardPathForRole(profile?.role);
  const getProfileLink = () => getProfilePathForRole(profile?.role);
  const getSupportLink = () => getSupportPathForRole(profile?.role);

  const displayName = profile?.name || user?.displayName || 'User';
  const displayAvatar = profile?.avatar || user?.photoURL || '';

  return (
    <>
      <header className="flex h-16 items-center justify-between gap-3 lg:gap-4 border-b bg-card px-3 sm:px-4 lg:px-6 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col overflow-y-auto w-72 sm:w-80">
              <RoleMobileNav
                role={profile?.role}
                customName={university.name !== 'Campora OS University' ? (university.shortName || university.name) : undefined}
                customLogoUrl={university.logoUrl}
              />
            </SheetContent>
          </Sheet>
          <Link href={getDashboardLink()} className="flex items-center whitespace-nowrap shrink-0">
            <span className="sm:hidden">
              {university.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={university.logoUrl}
                  alt={university.name}
                  className="h-7 w-7 rounded-lg object-cover border"
                />
              ) : (
                <CamporaMark size="md" />
              )}
            </span>
            <span className="hidden sm:inline-flex">
              <BrandLogo
                size="md"
                customName={university.name !== 'Campora OS University' ? (university.shortName || university.name) : undefined}
                customLogoUrl={university.logoUrl}
              />
            </span>
          </Link>
        </div>

        <div className="hidden md:flex flex-1 min-w-0 justify-center">
          {!isLoading && <RoleNav role={profile?.role} />}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full relative">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
                <span className="sr-only">Toggle notifications</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[calc(100vw-1.5rem)] sm:w-[360px] p-0">
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <div>
                  <DropdownMenuLabel className="p-0 text-sm font-semibold">Notifications</DropdownMenuLabel>
                  <p className="text-xs text-muted-foreground tabular-nums">{unreadCount} unread</p>
                </div>
                <div className="flex items-center gap-1">
                  {pushStatus !== 'granted' && (
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleEnablePush}>
                      <BellRing className="h-3.5 w-3.5 mr-1" /> Push
                    </Button>
                  )}
                  {unreadCount > 0 && (
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleMarkAllRead}>
                      <CheckCheck className="h-3.5 w-3.5 mr-1" /> Mark all
                    </Button>
                  )}
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y">
                {notifications && notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => handleMarkRead(notif)}
                      className={`p-3.5 text-sm transition-colors cursor-pointer hover:bg-muted/50 ${
                        !notif.read ? 'bg-primary/5' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium leading-snug">{notif.title}</p>
                        {!notif.read && <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{notif.message}</p>
                      <div className="flex items-center justify-between mt-2 text-[11px] text-muted-foreground">
                        <span className="tabular-nums">
                          {notif.createdAt?.toDate ? formatDistanceToNow(notif.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                        </span>
                        {notif.link && (
                          <Link
                            href={notif.link}
                            className="text-primary font-medium inline-flex items-center gap-1 hover:underline"
                          >
                            Open <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 px-4 text-center text-xs text-muted-foreground">
                    You are all caught up. Event confirmations, club updates, and placement alerts appear here.
                  </div>
                )}
              </div>
              <div className="border-t p-2 flex items-center justify-between gap-2 px-3">
                <Link href="/announcements" className="text-xs font-medium text-primary hover:underline">
                  Campus News
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs tabular-nums"
                  onClick={() => setEmailOutboxOpen(true)}
                >
                  <Mail className="h-3.5 w-3.5 mr-1" /> Demo Email Outbox ({demoEmails.length})
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" className="rounded-full">
                <Avatar className="h-8 w-8">
                  {displayAvatar && <AvatarImage src={displayAvatar} alt={displayName} referrerPolicy="no-referrer" />}
                  <AvatarFallback>{displayName.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <div className="font-medium">{displayName}</div>
                <div className="text-xs font-normal text-muted-foreground">{profile?.role || 'Member'}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={getProfileLink()}>Profile & Career</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={getSupportLink()}>Support</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {activeEmergency && (
        <div className="bg-destructive text-destructive-foreground px-4 lg:px-6 py-2.5 border-b border-destructive/30">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div className="flex items-start sm:items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-bold uppercase tracking-wide text-xs mr-2">{activeEmergency.category} Alert</span>
                <span className="font-semibold">{activeEmergency.title}:</span>{' '}
                <span className="opacity-95 line-clamp-1">{activeEmergency.content}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button size="sm" variant="secondary" className="h-7 text-xs" asChild>
                <Link href="/announcements">Emergency Contacts</Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs bg-transparent border-destructive-foreground/40 text-destructive-foreground hover:bg-destructive-foreground/10"
                onClick={() => handleAcknowledgeEmergency(activeEmergency.id)}
              >
                <Check className="h-3.5 w-3.5 mr-1" /> Acknowledge
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={emailOutboxOpen} onOpenChange={setEmailOutboxOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" /> Temporary Demo Email Outbox
            </DialogTitle>
            <DialogDescription>
              Captured transactional emails (confirmations, receipts, and reminders) while Resend SMTP keys are paused.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto divide-y border rounded-md">
            {demoEmails.length > 0 ? (
              demoEmails.map((entry) => (
                <div key={entry.id} className="p-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{entry.subject}</span>
                    <span className="uppercase text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted">
                      {entry.mode}
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    To: <span className="text-foreground">{entry.to}</span> · From: {entry.from}
                  </p>
                  <p className="text-foreground/90 pt-1 whitespace-pre-wrap">{entry.body}</p>
                  <p className="text-[11px] text-muted-foreground tabular-nums pt-0.5">
                    {new Date(entry.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            ) : (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No demo emails sent yet. Register for an event, pay a demo ticket, or trigger a test alert to inspect emails here.
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            {demoEmails.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  clearDemoEmails();
                  toast({ title: 'Outbox Cleared', description: 'All simulated demo emails were removed.' });
                }}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Clear Outbox
              </Button>
            )}
            <Button type="button" size="sm" onClick={() => setEmailOutboxOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
