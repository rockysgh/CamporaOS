'use client';

import { AppHeader } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Users,
  University,
  BarChart3,
  ShieldCheck,
  Check,
  X,
  LifeBuoy,
  Megaphone,
  Siren,
  Building2,
} from 'lucide-react';
import Link from 'next/link';
import { type User, type Ticket } from '@/types/campus';
import { useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { ClientOnly } from '@/components/ClientOnly';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, doc, updateDoc, where, query, addDoc, serverTimestamp } from 'firebase/firestore';
import { Textarea } from '@/components/ui/textarea';
import { sanitizeEmailKey } from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function SuperAdminDashboardView() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const { universityId, university } = useActiveCampus();

  const allUsersQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, 'users'), where('universityId', '==', universityId));
  }, [firestore, authUser, universityId]);
  const { data: allUsers } = useCollection<User>(allUsersQuery);

  const activeUsers = useMemo(
    () => (allUsers || []).filter((u) => u.status === 'Active'),
    [allUsers]
  );
  const pendingUsers = useMemo(
    () => (allUsers || []).filter((u) => u.status === 'Pending'),
    [allUsers]
  );

  const openTicketsQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(
      collection(firestore, `universities/${universityId}/tickets`),
      where('status', '==', 'Open')
    );
  }, [firestore, universityId, authUser]);
  const { data: openTickets } = useCollection<Ticket>(openTicketsQuery);

  const recentTicketsQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    return query(collection(firestore, `universities/${universityId}/tickets`));
  }, [firestore, universityId, authUser]);
  const { data: recentTickets } = useCollection<Ticket>(recentTicketsQuery);

  const [alertContent, setAlertContent] = useState('');

  const handleApproval = async (userId: string, userName: string, isApproved: boolean) => {
    if (!authUser) return;
    const nextStatus = isApproved ? 'Active' : 'Denied';
    const userDocRef = doc(firestore, 'users', userId);
    try {
      await updateDoc(userDocRef, { status: nextStatus });
      const targetUser = pendingUsers.find((u) => u.id === userId);
      const emailKey = sanitizeEmailKey(targetUser?.email);
      if (emailKey) {
        await updateDoc(doc(firestore, `universities/${universityId}/roleAssignments`, emailKey), {
          status: nextStatus,
        }).catch(() => {});
      }
      if (isApproved) {
        toast({ title: 'User Approved', description: `${userName} has been granted access.` });
      } else {
        toast({
          title: 'User Denied',
          description: `${userName}'s access has been denied.`,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Failed to update user approval status:', error);
      toast({
        title: 'Error',
        description: `Could not update user: ${error.message}`,
        variant: 'destructive',
      });
    }
  };

  const handleSendAlert = async () => {
    if (!authUser) return;
    if (!alertContent.trim()) {
      toast({
        title: 'Alert is empty',
        description: 'Please write a message for the alert.',
        variant: 'destructive',
      });
      return;
    }
    const newAnnouncementData = {
      title: 'EMERGENCY ALERT',
      content: alertContent,
      category: 'Urgent',
      date: serverTimestamp(),
    };
    try {
      await addDoc(
        collection(firestore, `universities/${universityId}/announcements`),
        newAnnouncementData
      );
      toast({
        title: 'Emergency Alert Sent',
        description: `Broadcasted to all members of ${university.name}.`,
      });
      setAlertContent('');
    } catch (error: any) {
      console.error('Failed to send emergency alert:', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background overflow-auto">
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
              <h1 className="text-2xl md:text-3xl font-headline font-bold">
                Super Admin Command Center
              </h1>
              <p className="text-sm text-muted-foreground">
                Campus-wide governance for <span className="font-medium text-foreground">{university.name}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild>
              <Link href="/admin/university">
                <University className="mr-2 h-4 w-4" />
                Institution Details
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Active Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeUsers.length}</div>
              <p className="text-xs text-muted-foreground">students, faculty &amp; staff</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Institution</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold truncate">{university.shortName || university.name}</div>
              <Link href="/admin/university" className="text-xs text-muted-foreground underline">
                Customize branding &amp; domain
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open Tickets</CardTitle>
              <LifeBuoy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{openTickets?.length || 0}</div>
              <Link href="/admin/support" className="text-xs text-muted-foreground underline">
                Require attention
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingUsers.length}</div>
              <p className="text-xs text-muted-foreground">Awaiting review</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Management Tools</CardTitle>
              <CardDescription>Access governance modules for {university.name}.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link
                href="/admin/users"
                className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                <Users className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">Users &amp; Admins</span>
              </Link>
              <Link
                href="/announcements"
                className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                <Megaphone className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">Announcements</span>
              </Link>
              <Link
                href="/admin/university"
                className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                <University className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">University Details</span>
              </Link>
              <Link
                href="/admin/analytics"
                className="flex flex-col items-center gap-2 rounded-lg border p-4 text-center hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                <BarChart3 className="h-8 w-8 text-primary" />
                <span className="font-medium text-sm">Analytics</span>
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Pending Requests</CardTitle>
              <CardDescription>Review and approve pending accounts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pendingUsers.length > 0 ? (
                pendingUsers.map((u) => (
                  <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border">
                    <div>
                      <div className="font-medium text-sm">{u.name}</div>
                      <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span>{u.email}</span>
                        <Badge variant="outline">{u.role}</Badge>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 border-green-500 text-green-500 hover:bg-green-500 hover:text-white"
                        onClick={() => handleApproval(u.id, u.name, true)}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleApproval(u.id, u.name, false)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No pending requests.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Support Tickets</CardTitle>
              <CardDescription>Open queries in {university.name}.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentTickets?.slice(0, 3).map((ticket) => (
                <div key={ticket.id} className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <div className="font-medium">
                      {ticket.title}{' '}
                      <span className="text-muted-foreground font-normal">by {ticket.studentName}</span>
                    </div>
                    <ClientOnly>
                      <p className="text-sm text-muted-foreground">
                        {ticket.category} • Submitted{' '}
                        {ticket.submitted ? formatDistanceToNow(ticket.submitted.toDate(), { addSuffix: true }) : '...'}
                      </p>
                    </ClientOnly>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        ticket.status === 'Open'
                          ? 'default'
                          : ticket.status === 'In Progress'
                          ? 'secondary'
                          : 'outline'
                      }
                    >
                      {ticket.status}
                    </Badge>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/support?ticketId=${ticket.id}`}>View Details</Link>
                    </Button>
                  </div>
                </div>
              ))}
              {recentTickets && recentTickets.length > 3 && (
                <Link href="/admin/support" className="text-sm font-medium text-primary hover:underline">
                  View all tickets
                </Link>
              )}
              {!recentTickets?.length && (
                <p className="text-center py-4 text-muted-foreground">No support tickets found.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Siren className="text-destructive" /> System Status &amp; Alerts
              </CardTitle>
              <CardDescription>Broadcast emergency alerts to {university.name}.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Textarea
                  placeholder="Type your emergency alert message here..."
                  value={alertContent}
                  onChange={(e) => setAlertContent(e.target.value)}
                  className="min-h-[100px]"
                />
              </div>
              <Button variant="destructive" className="w-full" onClick={handleSendAlert}>
                Send Emergency Alert
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
