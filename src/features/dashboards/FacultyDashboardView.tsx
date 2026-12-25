'use client';

import { AppHeader } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, Users, LifeBuoy, Megaphone, FileUp, FileText, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { type Ticket, type Resource, type Announcement, type Course } from '@/types/campus';
import { collection, query, where, limit, orderBy } from 'firebase/firestore';
import { ClientOnly } from '@/components/ClientOnly';
import { Badge } from '@/components/ui/badge';
import { useMemo } from 'react';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function FacultyDashboardView() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { universityId, university } = useActiveCampus();

  const myAnnouncementsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/announcements`), orderBy('date', 'desc'), limit(3));
  }, [firestore, universityId, user]);
  const { data: announcements } = useCollection<Announcement>(myAnnouncementsQuery);

  const assignedQueriesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/tickets`), where('category', '==', 'Academic'));
  }, [firestore, universityId, user]);
  const { data: rawQueries } = useCollection<Ticket>(assignedQueriesQuery);
  const queries = useMemo(
    () => (rawQueries || []).filter((q) => q.status !== 'Closed').slice(0, 3),
    [rawQueries]
  );

  const myResourcesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/resources`), orderBy('uploadDate', 'desc'), limit(3));
  }, [firestore, universityId, user]);
  const { data: resources } = useCollection<Resource>(myResourcesQuery);

  const myCoursesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/courses`), where('facultyId', '==', user.uid));
  }, [firestore, universityId, user]);
  const { data: courses } = useCollection<Course>(myCoursesQuery);

  if (!isUserLoading && !user) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Faculty Sign In Required</CardTitle>
            <CardDescription>Please sign in with your faculty account to manage courses and student queries.</CardDescription>
            <Button className="mt-6 w-full" asChild><Link href="/login">Go to Log In</Link></Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-headline font-bold">Faculty Dashboard</h1>
            <p className="text-muted-foreground">{university.name} · Manage your announcements, resources, and student queries.</p>
          </div>
          <Button size="lg" asChild>
            <Link href="/resources">
              <PlusCircle className="mr-2 h-5 w-5" />
              Upload Resource
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Active Queries</CardTitle>
              <LifeBuoy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{queries?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Assigned to you</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Resources Uploaded</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{resources?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Available to students</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Announcements</CardTitle>
              <Megaphone className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{announcements?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Broadcasted lately</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">My Courses</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{courses?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Active course rosters</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>My Announcements</CardTitle>
                <CardDescription>Latest updates you&apos;ve shared.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild><Link href="/announcements">View All</Link></Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {announcements?.map((ann) => (
                <div key={ann.id} className="p-3 border rounded-lg">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-sm">{ann.title}</p>
                    <Badge variant="secondary" className="text-[10px]">{ann.category}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{ann.content}</p>
                </div>
              ))}
              {!announcements?.length && <p className="text-center py-4 text-sm text-muted-foreground">No announcements posted yet.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Student Queries</CardTitle>
                <CardDescription>Academic questions awaiting your response.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild><Link href="/support">Manage</Link></Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {queries?.map((qItem) => (
                <div key={qItem.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{qItem.title}</p>
                    <p className="text-[10px] text-muted-foreground">By {qItem.studentName}</p>
                  </div>
                  <Badge className="text-[10px]">{qItem.status}</Badge>
                </div>
              ))}
              {!queries?.length && <p className="text-center py-4 text-sm text-muted-foreground">All caught up! No pending queries.</p>}
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Uploaded Resources</CardTitle>
                <CardDescription>Recently shared study materials and documents.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild><Link href="/resources">Manage Catalog</Link></Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                {resources?.map((resource) => (
                  <div key={resource.id} className="p-4 border rounded-lg flex flex-col justify-between">
                    <div className="flex items-start gap-3 mb-2">
                      <FileText className="h-5 w-5 text-primary shrink-0" />
                      <div>
                        <p className="font-medium text-sm line-clamp-1">{resource.title}</p>
                        <p className="text-[10px] text-muted-foreground">{resource.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-4">
                      <ClientOnly>
                        <span className="text-[10px] text-muted-foreground">
                          {resource.uploadDate ? formatDistanceToNow(resource.uploadDate.toDate(), { addSuffix: true }) : ''}
                        </span>
                      </ClientOnly>
                      <Button variant="ghost" size="icon" className="h-6 w-6"><FileUp className="h-3 w-3" /></Button>
                    </div>
                  </div>
                ))}
                {!resources?.length && <p className="text-center py-8 text-sm text-muted-foreground col-span-3">No resources uploaded yet.</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
