'use client';

import Link from 'next/link';
import { ArrowLeft, BarChart3, Briefcase, Calendar, LifeBuoy, Users } from 'lucide-react';
import { collection, query, where } from 'firebase/firestore';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppHeader } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { getDashboardPathForRole } from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function AnalyticsOverviewView() {
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const { profile, universityId, university, isSuperAdmin } = useActiveCampus();

  const usersQuery = useMemoFirebase(
    () =>
      authUser
        ? query(collection(firestore, 'users'), where('universityId', '==', universityId))
        : null,
    [firestore, authUser, universityId]
  );
  const eventsQuery = useMemoFirebase(
    () => (authUser ? query(collection(firestore, `universities/${universityId}/events`)) : null),
    [firestore, authUser, universityId]
  );
  const registrationsQuery = useMemoFirebase(
    () => (authUser ? query(collection(firestore, `universities/${universityId}/registrations`)) : null),
    [firestore, authUser, universityId]
  );
  const societiesQuery = useMemoFirebase(
    () => (authUser ? query(collection(firestore, `universities/${universityId}/societies`)) : null),
    [firestore, authUser, universityId]
  );
  const placementsQuery = useMemoFirebase(
    () => (authUser ? query(collection(firestore, `universities/${universityId}/placements`)) : null),
    [firestore, authUser, universityId]
  );
  const ticketsQuery = useMemoFirebase(
    () => (authUser ? query(collection(firestore, `universities/${universityId}/tickets`)) : null),
    [firestore, authUser, universityId]
  );

  const { data: users } = useCollection(usersQuery);
  const { data: events } = useCollection(eventsQuery);
  const { data: registrations } = useCollection(registrationsQuery);
  const { data: societies } = useCollection(societiesQuery);
  const { data: placements } = useCollection(placementsQuery);
  const { data: tickets } = useCollection(ticketsQuery);

  const chartData = [
    { metric: 'Users', count: users?.length || 0 },
    { metric: 'Events', count: events?.length || 0 },
    { metric: 'Registrations', count: registrations?.length || 0 },
    { metric: 'Clubs', count: societies?.length || 0 },
    { metric: 'Jobs', count: placements?.length || 0 },
    { metric: 'Tickets', count: tickets?.length || 0 },
  ];

  const backHref = getDashboardPathForRole(profile?.role || 'Admin');

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-6 p-4 lg:p-8 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl md:text-2xl font-headline font-bold">
              {isSuperAdmin ? `System Analytics — ${university.name}` : `${university.name} Analytics`}
            </h1>
            <p className="text-xs text-muted-foreground">
              Live engagement, registrations, and module metrics for {university.name}.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">
                {isSuperAdmin ? 'Total Users' : 'Registered Users'}
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{users?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Across all campus roles</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Events &amp; Passes</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{events?.length || 0}</div>
              <p className="text-xs text-muted-foreground">
                {registrations?.length || 0} total registrations
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Societies &amp; Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">
                {(societies?.length || 0) + (placements?.length || 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                {societies?.length || 0} clubs · {placements?.length || 0} placements
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Support Queue</CardTitle>
              <LifeBuoy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums">{tickets?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Total helpdesk tickets</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-5 w-5 text-primary" /> Engagement Metrics
            </CardTitle>
            <CardDescription>
              Live record volume across campus collections in Firestore.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[360px] pt-4 border-t">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="metric" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
