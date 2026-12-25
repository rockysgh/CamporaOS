'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  ArrowLeft,
  Bold,
  Bookmark,
  Check,
  List,
  Phone,
  PlusCircle,
  Share2,
  ShieldAlert,
  Trash2,
  Eye,
} from 'lucide-react';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { AppHeader } from '@/components/layout/header';
import { ClientOnly } from '@/components/ClientOnly';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { getDashboardPathForRole } from '@/lib/auth/roles';
import { EMERGENCY_DIRECTORY } from '@/lib/constants/campus';
import { useActiveCampus } from '@/lib/campus/use-active-campus';
import type { Announcement } from '@/types/campus';

const CATEGORIES: Announcement['category'][] = [
  'Academic',
  'Administrative',
  'Placements',
  'General',
  'Emergency',
  'Urgent',
];

const AUDIENCES = ['All', 'Computer Science', 'Electrical', 'Mechanical', 'Business', 'Faculty'];

export function AnnouncementsView() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { profile, universityId } = useActiveCampus();

  const announcementsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/announcements`),
      orderBy('date', 'desc')
    );
  }, [firestore, user, universityId]);
  const { data: announcements, isLoading } = useCollection<Announcement>(announcementsQuery);

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [catFilter, setCatFilter] = useState<string>('All');
  const [selectedAnn, setSelectedAnn] = useState<Announcement | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('Academic');
  const [targetAudience, setTargetAudience] = useState('All');
  const [topicsInput, setTopicsInput] = useState('Academic, Campus');
  const [publishAtInput, setPublishAtInput] = useState('');
  const [expiresAtInput, setExpiresAtInput] = useState('');
  const [content, setContent] = useState('');

  const userRole = profile?.role;
  const canManage = userRole === 'Admin' || userRole === 'SuperAdmin' || userRole === 'Faculty';

  const visibleAnnouncements = useMemo(() => {
    if (!announcements) return [];
    const now = new Date();
    return announcements.filter((ann) => {
      if (!canManage) {
        if (ann.publishAt?.toDate && ann.publishAt.toDate() > now) return false;
        if (ann.expiresAt?.toDate && ann.expiresAt.toDate() < now) return false;
      }
      if (catFilter !== 'All' && ann.category !== catFilter) return false;
      return true;
    });
  }, [announcements, canManage, catFilter]);

  const personalizedFeed = useMemo(() => {
    const topics = profile?.followedTopics || [];
    const societies = profile?.followedSocieties || [];
    const dept = profile?.department;
    return [...visibleAnnouncements].sort((a, b) => {
      const score = (item: Announcement) => {
        let s = 0;
        if (item.category === 'Emergency' || item.category === 'Urgent') s += 10;
        if (dept && item.targetAudience === dept) s += 5;
        if (item.topics?.some((t) => topics.includes(t)) || topics.includes(item.category)) s += 3;
        if (item.organizationName && societies.includes(item.organizationName)) s += 3;
        if (user && !item.readBy?.includes(user.uid)) s += 2;
        return s;
      };
      return score(b) - score(a);
    });
  }, [visibleAnnouncements, profile, user]);

  const emergencyAlerts = useMemo(
    () => visibleAnnouncements.filter((a) => a.category === 'Emergency' || a.category === 'Urgent'),
    [visibleAnnouncements]
  );

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        category,
        targetAudience,
        topics: topicsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        content: content.trim(),
        date: serverTimestamp(),
        authorName: profile?.name || user.displayName || profile?.role || 'Staff',
        readBy: [],
        bookmarkedBy: [],
        acknowledgedBy: [],
      };
      if (publishAtInput) payload.publishAt = new Date(publishAtInput);
      if (expiresAtInput) payload.expiresAt = new Date(expiresAtInput);
      if (category === 'Emergency' || category === 'Urgent') {
        payload.emergencyContacts = EMERGENCY_DIRECTORY;
      }

      await addDoc(
        collection(firestore, `universities/${universityId}/announcements`),
        payload
      );
      toast({ title: 'Announcement Published', description: `"${title}" is now scheduled/live.` });
      setIsNewOpen(false);
      setTitle('');
      setContent('');
      setPublishAtInput('');
      setExpiresAtInput('');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to publish announcement.';
      console.error('Failed to add announcement:', error);
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
  };

  const handleDelete = async (ann: Announcement) => {
    if (!ann.id) return;
    try {
      await deleteDoc(doc(firestore, `universities/${universityId}/announcements`, ann.id));
      toast({ title: 'Announcement Deleted', variant: 'destructive' });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Delete failed.';
      console.error('Failed to delete announcement:', error);
      toast({ title: 'Delete Failed', description: message, variant: 'destructive' });
    }
  };

  const handleToggleRead = async (ann: Announcement) => {
    if (!ann.id || !user) return;
    const isRead = ann.readBy?.includes(user.uid);
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/announcements`, ann.id), {
        readBy: isRead ? arrayRemove(user.uid) : arrayUnion(user.uid),
      });
    } catch (error) {
      console.error('Failed to toggle read status:', error);
    }
  };

  const handleToggleBookmark = async (ann: Announcement) => {
    if (!ann.id || !user) return;
    const isSaved = ann.bookmarkedBy?.includes(user.uid);
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/announcements`, ann.id), {
        bookmarkedBy: isSaved ? arrayRemove(user.uid) : arrayUnion(user.uid),
      });
      toast({ title: isSaved ? 'Removed Bookmark' : 'Saved to Bookmarks' });
    } catch (error) {
      console.error('Failed to toggle bookmark:', error);
    }
  };

  const handleAcknowledge = async (ann: Announcement) => {
    if (!ann.id || !user) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/announcements`, ann.id), {
        acknowledgedBy: arrayUnion(user.uid),
        readBy: arrayUnion(user.uid),
      });
      toast({ title: 'Emergency Alert Acknowledged' });
    } catch (error) {
      console.error('Failed to acknowledge alert:', error);
    }
  };

  const handleToggleFollowTopic = async (topic: string) => {
    if (!user) return;
    const current = profile?.followedTopics || [];
    const next = current.includes(topic)
      ? current.filter((t) => t !== topic)
      : [...current, topic];
    try {
      await updateDoc(doc(firestore, 'users', user.uid), { followedTopics: next });
      toast({ title: current.includes(topic) ? `Unfollowed ${topic}` : `Following ${topic}` });
    } catch (error) {
      console.error('Failed to update followed topics:', error);
    }
  };

  const handleShare = async (ann: Announcement) => {
    try {
      await navigator.clipboard.writeText(`${ann.title} — ${window.location.origin}/announcements`);
      toast({ title: 'Link Copied', description: 'Announcement link copied to clipboard.' });
    } catch (error) {
      console.error('Failed to copy announcement link:', error);
    }
  };

  const insertFormat = (snippet: string) => {
    setContent((prev) => `${prev}${prev && !prev.endsWith('\n') ? '\n' : ''}${snippet}`);
  };

  const renderFeedList = (items: Announcement[]) => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((ann) => {
        const isRead = user ? ann.readBy?.includes(user.uid) : false;
        const isSaved = user ? ann.bookmarkedBy?.includes(user.uid) : false;
        const isAcked = user ? ann.acknowledgedBy?.includes(user.uid) : false;
        const isEmergency = ann.category === 'Emergency' || ann.category === 'Urgent';

        return (
          <Card
            key={ann.id}
            className={`border flex flex-col ${isEmergency ? 'border-destructive/60' : ''}`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className={`font-semibold ${isEmergency ? 'text-destructive' : 'text-primary'}`}>
                  {ann.category} · {ann.targetAudience || 'All'}
                </span>
                <ClientOnly>
                  <span className="text-muted-foreground tabular-nums">
                    {ann.date?.toDate ? format(ann.date.toDate(), 'MMM d') : ''}
                  </span>
                </ClientOnly>
              </div>
              <CardTitle className="text-base line-clamp-2">{ann.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col flex-1 justify-between gap-4">
              <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed whitespace-pre-wrap">
                {ann.content}
              </p>
              <div className="flex items-center justify-between pt-3 border-t text-xs">
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => handleToggleBookmark(ann)}
                    title="Bookmark"
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-primary text-primary' : ''}`} />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => handleShare(ann)}
                    title="Copy Link"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => handleToggleRead(ann)}
                    title="Mark Read/Unread"
                  >
                    <Eye className={`h-3.5 w-3.5 ${isRead ? 'text-green-600' : 'text-muted-foreground'}`} />
                  </Button>
                  {canManage && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => handleDelete(ann)}
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {isEmergency && !isAcked && (
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-7 text-xs px-2"
                      onClick={() => handleAcknowledge(ann)}
                    >
                      Acknowledge
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setSelectedAnn(ann);
                      if (user && !isRead) handleToggleRead(ann);
                    }}
                  >
                    Read More
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
      {items.length === 0 && (
        <div className="col-span-full text-center py-12 border border-dashed rounded-lg text-sm text-muted-foreground">
          No updates in this feed view.
        </div>
      )}
    </div>
  );

  if (!isUserLoading && !user) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Sign In Required</CardTitle>
            <CardDescription>
              Please sign in with your campus account to view university news and announcements.
            </CardDescription>
            <Button className="mt-6 w-full" asChild>
              <Link href="/login">Go to Log In</Link>
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 lg:p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="h-8 w-8" asChild>
              <Link href={getDashboardPathForRole(userRole)}>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-headline font-bold">
                College News &amp; Alerts
              </h1>
              <p className="text-sm text-muted-foreground">
                Personalized campus updates, scheduled notices, and emergency alerts.
              </p>
            </div>
          </div>

          {canManage && (
            <Dialog open={isNewOpen} onOpenChange={setIsNewOpen}>
              <DialogTrigger asChild>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" /> Post Announcement
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-xl">
                <DialogHeader>
                  <DialogTitle>Publish Campus Announcement</DialogTitle>
                  <DialogDescription>
                    Target specific cohorts, schedule publishing, or issue priority emergency alerts.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddAnnouncement} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Headline</Label>
                    <Input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Spring Career Fair Schedule & Room Assignments"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Select
                        value={category}
                        onValueChange={(v: Announcement['category']) => setCategory(v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Target Audience</Label>
                      <Select value={targetAudience} onValueChange={setTargetAudience}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {AUDIENCES.map((a) => (
                            <SelectItem key={a} value={a}>
                              {a}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Schedule Publish (Optional)</Label>
                      <Input
                        type="datetime-local"
                        value={publishAtInput}
                        onChange={(e) => setPublishAtInput(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Expiration Date (Optional)</Label>
                      <Input
                        type="datetime-local"
                        value={expiresAtInput}
                        onChange={(e) => setExpiresAtInput(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Topics (Comma-separated)</Label>
                    <Input
                      value={topicsInput}
                      onChange={(e) => setTopicsInput(e.target.value)}
                      placeholder="Academic, Engineering, Exams"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label>Body Content</Label>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-xs"
                          onClick={() => insertFormat('**Highlight:** ')}
                        >
                          <Bold className="h-3 w-3 mr-1" /> Highlight
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-xs"
                          onClick={() => insertFormat('• Key item')}
                        >
                          <List className="h-3 w-3 mr-1" /> Bullet
                        </Button>
                      </div>
                    </div>
                    <Textarea
                      rows={5}
                      required
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                    />
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" variant="outline">
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button type="submit">Publish Notice</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-destructive">
                <ShieldAlert className="h-4 w-4" /> Active Emergency &amp; Priority Alerts
              </CardTitle>
              <CardDescription>Urgent notices requiring campus acknowledgment.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {emergencyAlerts.length > 0 ? (
                emergencyAlerts.map((alert) => {
                  const isAcked = user ? alert.acknowledgedBy?.includes(user.uid) : false;
                  return (
                    <div
                      key={alert.id}
                      className="border border-destructive/40 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm">{alert.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{alert.content}</p>
                        <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                          {alert.acknowledgedBy?.length || 0} acknowledgments recorded
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={isAcked ? 'secondary' : 'destructive'}
                        disabled={isAcked}
                        onClick={() => handleAcknowledge(alert)}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> {isAcked ? 'Acknowledged' : 'Acknowledge'}
                      </Button>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted-foreground">No active emergency campus alerts.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" /> Emergency Contacts
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y text-xs">
              {EMERGENCY_DIRECTORY.map((c) => (
                <div
                  key={c.label}
                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold">{c.label}</p>
                    <p className="text-muted-foreground">{c.location}</p>
                  </div>
                  <span className="font-mono font-semibold text-primary tabular-nums">{c.phone}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-y py-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold mr-1">Follow Topics:</span>
            {['Academic', 'Administrative', 'Placements', 'Technology', 'Cultural'].map((topic) => {
              const following = profile?.followedTopics?.includes(topic);
              return (
                <Button
                  key={topic}
                  size="sm"
                  variant={following ? 'default' : 'outline'}
                  className="h-7 text-xs"
                  onClick={() => handleToggleFollowTopic(topic)}
                >
                  {following ? `✓ ${topic}` : `+ ${topic}`}
                </Button>
              );
            })}
          </div>
          <Select value={catFilter} onValueChange={setCatFilter}>
            <SelectTrigger className="w-44 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Categories</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <p className="text-center py-10 text-sm text-muted-foreground">Loading announcements...</p>
        ) : (
          <Tabs defaultValue="personalized" className="w-full">
            <TabsList>
              <TabsTrigger value="personalized">For You ({personalizedFeed.length})</TabsTrigger>
              <TabsTrigger value="all">All Updates ({visibleAnnouncements.length})</TabsTrigger>
              <TabsTrigger value="unread">
                Unread ({visibleAnnouncements.filter((a) => !user || !a.readBy?.includes(user.uid)).length})
              </TabsTrigger>
              <TabsTrigger value="saved">
                Bookmarked ({visibleAnnouncements.filter((a) => user && a.bookmarkedBy?.includes(user.uid)).length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="personalized" className="mt-6">
              {renderFeedList(personalizedFeed)}
            </TabsContent>
            <TabsContent value="all" className="mt-6">
              {renderFeedList(visibleAnnouncements)}
            </TabsContent>
            <TabsContent value="unread" className="mt-6">
              {renderFeedList(
                visibleAnnouncements.filter((a) => !user || !a.readBy?.includes(user.uid))
              )}
            </TabsContent>
            <TabsContent value="saved" className="mt-6">
              {renderFeedList(
                visibleAnnouncements.filter((a) => user && a.bookmarkedBy?.includes(user.uid))
              )}
            </TabsContent>
          </Tabs>
        )}

        <Dialog open={!!selectedAnn} onOpenChange={(o) => !o && setSelectedAnn(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-headline">{selectedAnn?.title}</DialogTitle>
              <DialogDescription>
                {selectedAnn?.category} · Target: {selectedAnn?.targetAudience || 'All'} ·{' '}
                {selectedAnn?.date?.toDate ? format(selectedAnn.date.toDate(), 'PPP p') : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 text-sm whitespace-pre-wrap leading-relaxed border-t">
              {selectedAnn?.content}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => selectedAnn && handleShare(selectedAnn)}>
                <Share2 className="h-4 w-4 mr-1.5" /> Copy Share Link
              </Button>
              <Button onClick={() => setSelectedAnn(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
