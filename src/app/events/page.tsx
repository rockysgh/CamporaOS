'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { type Event } from '@/types/campus';
import { PlusCircle, Calendar as CalendarIcon, MapPin, Search, Video } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { format, startOfToday } from 'date-fns';
import { useState, useEffect, useMemo } from 'react';
import { AppHeader } from '@/components/layout/header';
import { ClientOnly } from '@/components/ClientOnly';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

const CATEGORIES = ['All', 'Academic', 'Cultural', 'Sports', 'Social', 'Workshop', 'Other'];

function EventCard({ event }: { event: Event }) {
  return (
    <Card className="overflow-hidden border hover:border-primary/40 transition-colors flex flex-col">
      <CardHeader className="p-0">
        <Link href={`/events/${event.id}`}>
          <div className="relative overflow-hidden h-44 bg-muted">
            <Image
              src={event.imageUrl || '/images/campus-event-tech.jpg'}
              alt={event.title}
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </Link>
      </CardHeader>
      <CardContent className="p-4 flex flex-col flex-1">
        <div className="text-xs font-medium text-muted-foreground mb-1.5 flex items-center gap-1.5">
          <span className="text-primary">{event.category}</span>
          <span>·</span>
          <span>{event.isVirtual ? (event.isWebinar ? 'Webinar' : 'Virtual') : 'In-Person'}</span>
          {event.status !== 'Published' && (
            <>
              <span>·</span>
              <span className="text-amber-600 dark:text-amber-400 font-semibold">{event.status}</span>
            </>
          )}
        </div>

        <CardTitle className="text-lg font-headline font-bold mb-1.5 line-clamp-1">
          <Link href={`/events/${event.id}`} className="hover:text-primary transition-colors">
            {event.title}
          </Link>
        </CardTitle>
        <p className="text-xs text-muted-foreground mb-4 line-clamp-2 flex-1">{event.description}</p>

        <div className="space-y-1.5 text-xs text-muted-foreground border-t pt-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
            <ClientOnly>
              <span className="tabular-nums">
                {event.date?.toDate ? format(event.date.toDate(), 'MMM d, yyyy · p') : 'TBA'}
              </span>
            </ClientOnly>
          </div>
          <div className="flex items-center gap-2">
            {event.isVirtual ? <Video className="h-3.5 w-3.5 shrink-0" /> : <MapPin className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{event.isVirtual ? 'Online Session' : event.venue || event.location}</span>
          </div>
        </div>

        <div className="flex justify-between items-center mt-4 pt-3 border-t">
          <div className="text-sm font-bold text-foreground tabular-nums">
            {event.price > 0 ? `$${event.price.toFixed(2)}` : 'Free'}
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href={`/events/${event.id}`}>Register & Details</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function EventsPage() {
  const firestore = useFirestore();
  const { user: authUser, isUserLoading } = useUser();
  const { profile, universityId } = useActiveCampus();

  const [storedRole, setStoredRole] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [formatFilter, setFormatFilter] = useState<'all' | 'virtual' | 'in-person'>('all');

  useEffect(() => {
    setStoredRole(localStorage.getItem('userRole'));
  }, []);

  const userRole = profile?.role || storedRole;
  const isStaff = !!(userRole && ['Admin', 'SuperAdmin', 'Faculty', 'Society Head', 'Events Organizer'].includes(userRole));

  const eventsQuery = useMemoFirebase(() => {
    if (!authUser) return null;
    const baseRef = collection(firestore, `universities/${universityId}/events`);
    return query(baseRef, orderBy('date', 'desc'));
  }, [firestore, authUser, universityId]);

  const { data: events, isLoading } = useCollection<Event>(eventsQuery);

  const filteredEvents = useMemo(() => {
    if (!events) return [];
    return events.filter((e) => {
      if (!isStaff && e.status !== 'Published') return false;
      const matchesSearch =
        !searchTerm ||
        e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.society.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = selectedCategory === 'All' || e.category === selectedCategory;
      const matchesFmt =
        formatFilter === 'all' ||
        (formatFilter === 'virtual' && e.isVirtual) ||
        (formatFilter === 'in-person' && !e.isVirtual);
      return matchesSearch && matchesCat && matchesFmt;
    });
  }, [events, isStaff, searchTerm, selectedCategory, formatFilter]);

  const today = startOfToday();
  const upcomingEvents = filteredEvents
    .filter((e) => e.status === 'Published' && e.date?.toDate && e.date.toDate() >= today)
    .sort((a, b) => a.date.toMillis() - b.date.toMillis());
  const pastEvents = filteredEvents
    .filter((e) => e.status === 'Published' && e.date?.toDate && e.date.toDate() < today)
    .sort((a, b) => b.date.toMillis() - a.date.toMillis());
  const draftOrArchived = filteredEvents.filter((e) => e.status !== 'Published');

  if (!isUserLoading && !authUser) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Sign In Required</CardTitle>
            <p className="text-sm text-muted-foreground">Please sign in with your campus account to browse events and register for passes.</p>
            <Button className="mt-6 w-full" asChild><Link href="/login">Go to Log In</Link></Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 lg:p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-headline font-bold tracking-tight">Campus Events</h1>
            <p className="text-sm text-muted-foreground mt-1">Workshops, webinars, hackathons, and cultural gatherings.</p>
          </div>
          {isStaff && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button asChild className="whitespace-nowrap shrink-0">
                <Link href="/events/create">
                  <PlusCircle className="mr-2 h-4 w-4" /> Create Event
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search events, clubs, or topics..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={selectedCategory === cat ? 'default' : 'outline'}
                onClick={() => setSelectedCategory(cat)}
                className="h-8 text-xs"
              >
                {cat}
              </Button>
            ))}
            <div className="h-5 w-px bg-border mx-1 hidden sm:block" />
            {(['all', 'in-person', 'virtual'] as const).map((fmt) => (
              <Button
                key={fmt}
                size="sm"
                variant={formatFilter === fmt ? 'secondary' : 'ghost'}
                onClick={() => setFormatFilter(fmt)}
                className="h-8 text-xs capitalize"
              >
                {fmt}
              </Button>
            ))}
          </div>
        </div>

        {isLoading && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-80 border rounded-lg bg-muted/40 animate-pulse" />
            ))}
          </div>
        )}

        {!isLoading && (
          <Tabs defaultValue="upcoming" className="w-full">
            <TabsList>
              <TabsTrigger value="upcoming" className="tabular-nums">Upcoming ({upcomingEvents.length})</TabsTrigger>
              <TabsTrigger value="past" className="tabular-nums">Past ({pastEvents.length})</TabsTrigger>
              {isStaff && (
                <TabsTrigger value="drafts" className="tabular-nums">Drafts & Archived ({draftOrArchived.length})</TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="upcoming" className="mt-6">
              {upcomingEvents.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {upcomingEvents.map((event) => <EventCard key={event.id} event={event} />)}
                </div>
              ) : (
                <div className="text-center py-16 border border-dashed rounded-lg">
                  <CalendarIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="font-medium">No upcoming events match your filter</p>
                  <p className="text-xs text-muted-foreground mt-1">Clear filters or check back for new announcements.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="past" className="mt-6">
              {pastEvents.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {pastEvents.map((event) => <EventCard key={event.id} event={event} />)}
                </div>
              ) : (
                <div className="text-center py-16 border border-dashed rounded-lg text-sm text-muted-foreground">
                  No past events recorded yet.
                </div>
              )}
            </TabsContent>

            {isStaff && (
              <TabsContent value="drafts" className="mt-6">
                {draftOrArchived.length > 0 ? (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {draftOrArchived.map((event) => <EventCard key={event.id} event={event} />)}
                  </div>
                ) : (
                  <div className="text-center py-16 border border-dashed rounded-lg text-sm text-muted-foreground">
                    No draft or archived events.
                  </div>
                )}
              </TabsContent>
            )}
          </Tabs>
        )}
      </main>
    </div>
  );
}