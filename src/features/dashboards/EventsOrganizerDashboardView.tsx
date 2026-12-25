'use client';

import { AppHeader } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Users, BarChart3, PlusCircle, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { type Event } from '@/types/campus';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, limit } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { useMemo } from 'react';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function EventsOrganizerDashboardView() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { universityId } = useActiveCampus();

  const eventsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/events`), limit(20));
  }, [firestore, universityId, user]);
  const { data: events, isLoading } = useCollection<Event>(eventsQuery);

  const registrationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/registrations`));
  }, [firestore, universityId, user]);
  const { data: allRegistrations } = useCollection(registrationsQuery);

  const feedbackQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/feedback`));
  }, [firestore, universityId, user]);
  const { data: allFeedback } = useCollection(feedbackQuery);

  const avgRating = useMemo(() => {
    if (!allFeedback || allFeedback.length === 0) return '0.0';
    return (allFeedback.reduce((acc: number, f: any) => acc + f.rating, 0) / allFeedback.length).toFixed(1);
  }, [allFeedback]);

  const categoryStats = useMemo(() => {
    if (!events) return [];
    const counts: Record<string, number> = {};
    events.forEach((e) => {
      counts[e.category] = (counts[e.category] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percent: Math.round((count / events.length) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [events]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-headline font-bold">Events Dashboard</h1>
            <p className="text-muted-foreground">Central hub for university event planning and analytics.</p>
          </div>
          <Button size="lg" asChild>
            <Link href="/events/create">
              <PlusCircle className="mr-2 h-5 w-5" />
              Create Global Event
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Total Events</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{events?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Active across campus</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Total Registrations</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allRegistrations?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Global student sign-ups</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {allRegistrations && allRegistrations.length > 0
                  ? Math.round((allRegistrations.filter((r: any) => r.status === 'attended').length / allRegistrations.length) * 100)
                  : 0}%
              </div>
              <p className="text-xs text-muted-foreground">Live from registrations</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Community Rating</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgRating}/5.0</div>
              <p className="text-xs text-muted-foreground">Based on {allFeedback?.length || 0} reviews</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Active &amp; Draft Events</CardTitle>
              <CardDescription>Manage the lifecycle of university-wide activities.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? <p className="text-center py-4">Loading...</p> : events?.map((event) => (
                <div key={event.id} className="flex flex-wrap items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm">{event.title}</p>
                      <Badge variant={event.status === 'Published' ? 'default' : 'outline'} className="text-[10px]">{event.status}</Badge>
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate">{event.description}</p>
                  </div>
                  <div className="flex items-center gap-6 mt-2 md:mt-0">
                    <div className="text-center">
                      <p className="text-xs font-bold">
                        {allRegistrations?.filter((r: any) => r.eventId === event.id).length || 0}
                      </p>
                      <p className="text-[10px] text-muted-foreground">Signed up</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" asChild><Link href={`/events/${event.id}`}>Manage</Link></Button>
                    </div>
                  </div>
                </div>
              ))}
              {!events?.length && <p className="text-center py-10 text-xs text-muted-foreground">No campus-wide events found.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Category Trends</CardTitle>
              <CardDescription>Event engagement by type.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {categoryStats.length > 0 ? categoryStats.map((stat) => (
                <div key={stat.name} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{stat.name} ({stat.count})</span>
                    <span className="font-bold">{stat.percent}%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${stat.percent}%` }} />
                  </div>
                </div>
              )) : (
                <p className="text-center py-10 text-xs text-muted-foreground italic">No event categories to analyze.</p>
              )}
              <p className="text-[10px] text-center text-muted-foreground italic mt-4">Real-time data from campus events.</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
