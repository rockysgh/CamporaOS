'use client';

import { AppHeader } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, CheckCircle, PlusCircle, History, ListFilter, FileText } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { type Resource } from '@/types/campus';
import { collection, query, orderBy } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ClientOnly } from '@/components/ClientOnly';
import Link from 'next/link';
import { useMemo } from 'react';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function LibraryHeadDashboardView() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { universityId } = useActiveCampus();

  const resourcesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/resources`), orderBy('uploadDate', 'desc'));
  }, [firestore, universityId, user]);
  const { data: allResources, isLoading } = useCollection<Resource>(resourcesQuery);

  const recentAddsCount = useMemo(() => {
    if (!allResources) return 0;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return allResources.filter((r) => r.uploadDate?.toDate() > sevenDaysAgo).length;
  }, [allResources]);

  const categoryCount = useMemo(() => {
    if (!allResources) return 0;
    return new Set(allResources.map((r) => r.category)).size;
  }, [allResources]);

  const typeDistribution = useMemo(() => {
    if (!allResources || allResources.length === 0) return { study: 0, official: 0 };
    const studyCount = allResources.filter((r) => r.type === 'Study Material').length;
    return {
      study: Math.round((studyCount / allResources.length) * 100),
      official: Math.round(((allResources.length - studyCount) / allResources.length) * 100),
    };
  }, [allResources]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 md:p-8 pt-6 overflow-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-headline font-bold">Library Console</h1>
            <p className="text-muted-foreground">Catalog management and resource archival oversight.</p>
          </div>
          <Button size="lg" asChild>
            <Link href="/resources">
              <PlusCircle className="mr-2 h-5 w-5" />
              Add to Catalog
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Total Materials</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allResources?.length || 0}</div>
              <p className="text-xs text-muted-foreground">In digital collection</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Recent Adds</CardTitle>
              <History className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">+{recentAddsCount}</div>
              <p className="text-xs text-muted-foreground">Past 7 days</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
              <ListFilter className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{categoryCount}</div>
              <p className="text-xs text-muted-foreground">Active document types</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium">System Status</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-500">Live</div>
              <p className="text-xs text-muted-foreground">Catalog synchronized</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="md:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recently Added Materials</CardTitle>
                <CardDescription>Latest uploads to the Resource Center.</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild><Link href="/resources">View Catalog</Link></Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? <p className="text-center py-4">Loading...</p> : allResources?.slice(0, 5).map((res) => (
                <div key={res.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium text-sm">{res.title}</p>
                      <p className="text-[10px] text-muted-foreground">{res.category} • Uploaded by {res.uploadedBy}</p>
                    </div>
                  </div>
                  <ClientOnly>
                    <Badge variant="outline" className="text-[10px]">{res.uploadDate ? format(res.uploadDate.toDate(), 'PPP') : ''}</Badge>
                  </ClientOnly>
                </div>
              ))}
              {!allResources?.length && !isLoading && <p className="text-center py-10 text-xs text-muted-foreground italic">Catalog is currently empty.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Resource Distribution</CardTitle>
              <CardDescription>Collection health metrics.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span>Study Materials</span>
                <span className="font-bold">{typeDistribution.study}%</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-blue-500" style={{ width: `${typeDistribution.study}%` }} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Official Documents</span>
                <span className="font-bold">{typeDistribution.official}%</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-orange-500" style={{ width: `${typeDistribution.official}%` }} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity Snapshot</CardTitle>
              <CardDescription>Latest catalog modifications.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {allResources?.slice(0, 3).map((res) => (
                <div key={res.id} className="flex items-start gap-3">
                  <div className="h-8 w-8 rounded bg-muted flex items-center justify-center font-bold text-xs text-muted-foreground">
                    {res.uploadedBy.charAt(0)}
                  </div>
                  <div>
                    <p className="text-xs"><span className="font-bold">{res.uploadedBy}</span> uploaded <span className="font-medium">{res.title}</span></p>
                    <ClientOnly>
                      <p className="text-[10px] text-muted-foreground">{res.uploadDate ? format(res.uploadDate.toDate(), 'p, MMM d') : ''}</p>
                    </ClientOnly>
                  </div>
                </div>
              ))}
              {!allResources?.length && !isLoading && <p className="text-xs text-muted-foreground">No recent activity.</p>}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
