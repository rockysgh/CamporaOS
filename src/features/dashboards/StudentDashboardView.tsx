'use client';

import Link from 'next/link';
import {
  Briefcase,
  Calendar,
  ExternalLink,
  FileText,
  Megaphone,
  ShieldAlert,
  Ticket,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { AppHeader } from '@/components/layout/header';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { format } from 'date-fns';
import { ClientOnly } from '@/components/ClientOnly';
import { useActiveCampus } from '@/lib/campus/use-active-campus';
import {
  type Announcement,
  type PlacementApplication,
  type Registration,
  type Society,
  type Ticket as SupportTicket,
} from '@/types/campus';
import { useMemo } from 'react';

export function StudentDashboardView() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { profile: userProfile, universityId, university } = useActiveCampus();

  const registrationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/registrations`),
      where('userId', '==', user.uid),
      limit(6)
    );
  }, [firestore, user, universityId]);
  const { data: registrations } = useCollection<Registration>(registrationsQuery);

  const societiesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/societies`),
      where(`members.${user.uid}`, 'in', ['member', 'officer', 'admin', 'owner']),
      limit(5)
    );
  }, [firestore, user, universityId]);
  const { data: joinedSocieties } = useCollection<Society>(societiesQuery);

  const applicationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/applications`),
      where('userId', '==', user.uid),
      limit(5)
    );
  }, [firestore, user, universityId]);
  const { data: placementApplications } = useCollection<PlacementApplication>(applicationsQuery);

  const announcementsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/announcements`),
      orderBy('date', 'desc'),
      limit(4)
    );
  }, [firestore, user, universityId]);
  const { data: announcements } = useCollection<Announcement>(announcementsQuery);

  const ticketsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/tickets`),
      where('studentId', '==', user.uid),
      limit(3)
    );
  }, [firestore, user, universityId]);
  const { data: tickets } = useCollection<SupportTicket>(ticketsQuery);

  const profileCompletion = useMemo(() => {
    if (!userProfile) return 0;
    const checks = [
      !!userProfile.name,
      !!userProfile.email,
      !!userProfile.department,
      !!(userProfile.skills && userProfile.skills.length > 0),
      !!(userProfile.resumeData?.summary || userProfile.resumeData?.resumeFileUrl),
      !!(userProfile.portfolioProjects && userProfile.portfolioProjects.length > 0),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [userProfile]);

  if (!isUserLoading && !user) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Sign In Required</CardTitle>
            <CardDescription>Please sign in to access your personalized student dashboard.</CardDescription>
            <Button className="mt-6 w-full" asChild><Link href="/login">Go to Log In</Link></Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 md:p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-headline font-bold tracking-tight">
              Welcome back, {userProfile?.name?.split(' ')[0] || 'Student'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {university.name} · {userProfile?.department || 'Student Portal'} · {userProfile?.studentId || 'Active Student'}
            </p>
          </div>
          <div className="w-full md:w-80 border rounded-lg p-3.5 bg-card space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span>Career &amp; Profile Readiness</span>
              <span className="text-primary font-bold tabular-nums">{profileCompletion}%</span>
            </div>
            <Progress value={profileCompletion} className="h-2" />
            <div className="flex justify-between items-center text-xs text-muted-foreground">
              <span>{profileCompletion < 100 ? 'Add skills & resume' : 'Profile complete'}</span>
              <Link href="/profile?tab=career" className="text-primary font-medium hover:underline">
                Update Profile
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Registered Events</CardTitle>
              <Ticket className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{registrations?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {registrations?.filter((r) => r.status === 'waitlisted').length || 0} waitlisted
              </p>
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Joined Societies</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{joinedSocieties?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">Active organizations</p>
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Job Applications</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{placementApplications?.length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {placementApplications?.filter((a) => a.status === 'Interview' || a.status === 'Offered').length || 0} in interview/offer
              </p>
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Support Queries</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{tickets?.filter((t) => t.status !== 'Closed').length || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">Open campus tickets</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 border">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Upcoming Event Tickets</CardTitle>
                <CardDescription>Digital passes and registration statuses.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/events">
                  Browse Events <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="divide-y">
              {registrations && registrations.length > 0 ? (
                registrations.map((reg) => (
                  <div key={reg.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-md">
                        <Calendar className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{reg.eventTitle || 'Campus Event'}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {reg.status} · {reg.ticketCode ? `Ticket ${reg.ticketCode}` : 'Pass active'}
                        </p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/events/${reg.eventId}`}>View Pass</Link>
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm mb-3">No registered events yet.</p>
                  <Button size="sm" asChild><Link href="/events">Discover Campus Events</Link></Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Campus News</CardTitle>
                <CardDescription>Targeted updates &amp; alerts.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/announcements">All</Link>
              </Button>
            </CardHeader>
            <CardContent className="divide-y">
              {announcements?.map((ann) => (
                <div key={ann.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium">
                    {(ann.category === 'Emergency' || ann.category === 'Urgent') && (
                      <ShieldAlert className="h-3.5 w-3.5 text-destructive shrink-0" />
                    )}
                    <span className={ann.category === 'Emergency' || ann.category === 'Urgent' ? 'text-destructive' : 'text-primary'}>
                      {ann.category}
                    </span>
                    <span className="text-muted-foreground">·</span>
                    <ClientOnly>
                      <span className="text-muted-foreground tabular-nums">
                        {ann.date?.toDate ? format(ann.date.toDate(), 'MMM d') : ''}
                      </span>
                    </ClientOnly>
                  </div>
                  <p className="font-semibold text-sm line-clamp-1">{ann.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{ann.content}</p>
                </div>
              ))}
              {!announcements?.length && (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  <Megaphone className="h-6 w-6 mx-auto mb-2 opacity-40" />
                  No announcements posted yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Placement Tracker</CardTitle>
                <CardDescription>Recent job and internship applications.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/placements">Job Board</Link>
              </Button>
            </CardHeader>
            <CardContent className="divide-y">
              {placementApplications && placementApplications.length > 0 ? (
                placementApplications.map((app) => (
                  <div key={app.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-sm">
                    <div>
                      <p className="font-medium">{app.jobTitle}</p>
                      <p className="text-xs text-muted-foreground">{app.company || 'Partner Company'}</p>
                    </div>
                    <span className="text-xs font-semibold text-primary">{app.status}</span>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  No applications submitted yet. Browse internships in the Placement Hub.
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">My Societies &amp; Clubs</CardTitle>
                <CardDescription>Campus communities you belong to.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/societies">Explore</Link>
              </Button>
            </CardHeader>
            <CardContent className="divide-y">
              {joinedSocieties && joinedSocieties.length > 0 ? (
                joinedSocieties.map((soc) => (
                  <div key={soc.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-sm">
                    <div>
                      <p className="font-medium">{soc.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{soc.memberCount} members</p>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/societies/${soc.id}`}>View</Link>
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  Not a member of any club yet. Apply to join organizations in the directory.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
