'use client';

import { AppHeader } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Users,
  ShieldCheck,
  LifeBuoy,
  Megaphone,
  Activity,
  Check,
  X,
  UserPlus,
  Calendar,
  Briefcase,
  BarChart3,
  University,
  Building2,
  Paintbrush,
} from 'lucide-react';
import Link from 'next/link';
import { type User, type Ticket, type Announcement, type Event, type Placement } from '@/types/campus';
import { useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { ClientOnly } from '@/components/ClientOnly';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, doc, updateDoc, where, query, limit, orderBy } from 'firebase/firestore';
import { sanitizeEmailKey } from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function AdminDashboardView() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const { universityId, university } = useActiveCampus();

  const allUsersQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, 'users'), where('universityId', '==', universityId));
  }, [firestore, authUser, universityId]);
  const { data: allUsers } = useCollection<User>(allUsersQuery);

  const pendingUsers = useMemo(
    () => (allUsers || []).filter((u) => u.status === 'Pending').slice(0, 5),
    [allUsers]
  );

  const openTicketsQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, `universities/${universityId}/tickets`), where('status', '==', 'Open'), limit(5));
  }, [firestore, universityId, authUser]);
  const { data: openTickets } = useCollection<Ticket>(openTicketsQuery);

  const latestAnnouncementQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, `universities/${universityId}/announcements`), orderBy('date', 'desc'), limit(1));
  }, [firestore, universityId, authUser]);
  const { data: latestAnnouncements } = useCollection<Announcement>(latestAnnouncementQuery);

  const latestEventQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, `universities/${universityId}/events`), orderBy('createdAt', 'desc'), limit(1));
  }, [firestore, universityId, authUser]);
  const { data: latestEvents } = useCollection<Event>(latestEventQuery);

  const latestJobQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, `universities/${universityId}/placements`), orderBy('postedDate', 'desc'), limit(1));
  }, [firestore, universityId, authUser]);
  const { data: latestJobs } = useCollection<Placement>(latestJobQuery);

  const handleApproval = async (userId: string, userName: string, isApproved: boolean) => {
    if (!authUser) return;
    const nextStatus = isApproved ? 'Active' : 'Denied';
    const userDocRef = doc(firestore, 'users', userId);
    try {
      await updateDoc(userDocRef, { status: nextStatus });
      const targetUser = allUsers?.find((u) => u.id === userId);
      const emailKey = sanitizeEmailKey(targetUser?.email);
      const targetUnivId = targetUser?.universityId || universityId;
      if (emailKey) {
        await updateDoc(doc(firestore, `universities/${targetUnivId}/roleAssignments`, emailKey), {
          status: nextStatus,
        }).catch(() => {});
      }
      toast({ title: isApproved ? 'User Approved' : 'User Denied', description: `${userName} status updated.` });
    } catch (error: any) {
      console.error('Failed to update user approval status:', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {university.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={university.logoUrl}
                alt={university.name}
                className="h-12 w-12 rounded-xl object-cover border bg-muted shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-xl border bg-primary/10 flex items-center justify-center shrink-0">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
            )}
            <div>
              <h1 className="text-2xl md:text-3xl font-headline font-bold text-foreground">
                {university.name} — Admin
              </h1>
              <p className="text-sm text-muted-foreground">
                {university.tagline || 'Manage students, faculty, events, notices, and campus dashboard branding.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/admin/university">
                <Paintbrush className="mr-2 h-4 w-4" />
                Customize Branding
              </Link>
            </Button>
            <Button size="lg" asChild>
              <Link href="/admin/users">
                <UserPlus className="mr-2 h-5 w-5" />
                Manage Roles
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">College Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allUsers?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Students, faculty &amp; staff</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingUsers.length}</div>
              <p className="text-xs text-muted-foreground">Awaiting review</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Open Support</CardTitle>
              <LifeBuoy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{openTickets?.length || 0}</div>
              <Link href="/admin/support" className="text-xs text-muted-foreground underline">
                Tickets needing attention
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Campus Status</CardTitle>
              <Activity className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-500">{university.status || 'Active'}</div>
              <p className="text-xs text-muted-foreground font-mono">{university.domain}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Campus Management Tools</CardTitle>
              <CardDescription>Operate student, faculty, team, event, and notice modules for {university.name}.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link href="/admin/users" className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent transition-colors">
                <Users className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">Users &amp; Faculty</span>
              </Link>
              <Link href="/announcements" className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent transition-colors">
                <Megaphone className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">Notices &amp; Alerts</span>
              </Link>
              <Link href="/admin/university" className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent transition-colors">
                <University className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">University Branding</span>
              </Link>
              <Link href="/admin/analytics" className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent transition-colors">
                <BarChart3 className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">Analytics</span>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Approval Queue</CardTitle>
                <CardDescription>Review pending campus members.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {pendingUsers.map((u) => (
                <div key={u.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{u.name}</p>
                    <p className="text-[10px] text-muted-foreground">{u.role}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="icon" variant="outline" className="h-8 w-8 text-green-500" onClick={() => handleApproval(u.id, u.name, true)}>
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="outline" className="h-8 w-8 text-destructive" onClick={() => handleApproval(u.id, u.name, false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {!pendingUsers.length && <p className="text-center py-4 text-xs text-muted-foreground italic">Queue is clear.</p>}
            </CardContent>
          </Card>

          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle>Campus Activity Snapshot</CardTitle>
              <CardDescription>Recent actions across {university.name}.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {latestAnnouncements?.[0] && (
                  <div className="flex items-center gap-4 text-sm">
                    <Megaphone className="h-4 w-4 text-blue-500" />
                    <p className="flex-1">
                      <span className="font-medium">Announcement Broadcasted</span>: &ldquo;{latestAnnouncements[0].title}&rdquo;
                    </p>
                    <ClientOnly>
                      <span className="text-xs text-muted-foreground">
                        {latestAnnouncements[0].date ? formatDistanceToNow(latestAnnouncements[0].date.toDate(), { addSuffix: true }) : ''}
                      </span>
                    </ClientOnly>
                  </div>
                )}
                {latestEvents?.[0] && (
                  <div className="flex items-center gap-4 text-sm">
                    <Calendar className="h-4 w-4 text-green-500" />
                    <p className="flex-1">
                      <span className="font-medium">New Event Created</span>: &ldquo;{latestEvents[0].title}&rdquo; by {latestEvents[0].society}
                    </p>
                    <ClientOnly>
                      <span className="text-xs text-muted-foreground">
                        {latestEvents[0].createdAt ? formatDistanceToNow(latestEvents[0].createdAt.toDate(), { addSuffix: true }) : ''}
                      </span>
                    </ClientOnly>
                  </div>
                )}
                {latestJobs?.[0] && (
                  <div className="flex items-center gap-4 text-sm">
                    <Briefcase className="h-4 w-4 text-orange-500" />
                    <p className="flex-1">
                      <span className="font-medium">Job Posting Live</span>: &ldquo;{latestJobs[0].title}&rdquo; at {latestJobs[0].company}
                    </p>
                    <ClientOnly>
                      <span className="text-xs text-muted-foreground">
                        {latestJobs[0].postedDate ? formatDistanceToNow(latestJobs[0].postedDate.toDate(), { addSuffix: true }) : ''}
                      </span>
                    </ClientOnly>
                  </div>
                )}
                {!latestAnnouncements?.length && !latestEvents?.length && !latestJobs?.length && (
                  <p className="text-center py-4 text-xs text-muted-foreground">No recent campus activity recorded.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
