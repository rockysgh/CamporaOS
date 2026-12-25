'use client';

import { useParams, notFound } from 'next/navigation';
import { AppHeader } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  Award,
  Briefcase,
  CheckCircle,
  ExternalLink,
  Globe,
  History,
  Send,
  Target,
  UserPlus,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { addDoc, arrayUnion, collection, doc, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { type Event, type Society, type SocietyApplication, type SocietyRole } from '@/types/campus';
import { useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { ClientOnly } from '@/components/ClientOnly';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export default function SocietyProfilePage() {
  const params = useParams();
  const societyId = params.id as string;
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { profile: userProfile, universityId } = useActiveCampus();

  const societyRef = useMemoFirebase(
    () => (user ? doc(firestore, `universities/${universityId}/societies`, societyId) : null),
    [firestore, universityId, societyId, user]
  );
  const { data: society, isLoading } = useDoc<Society>(societyRef);

  const rolesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/societyRoles`),
      where('societyId', '==', societyId)
    );
  }, [firestore, universityId, societyId, user]);
  const { data: rawRoles } = useCollection<SocietyRole>(rolesQuery);
  const openRoles = useMemo(
    () => rawRoles?.filter((r) => r.status === 'Open') || [],
    [rawRoles]
  );

  const myAppsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/societyApplications`),
      where('userId', '==', user.uid)
    );
  }, [firestore, universityId, user]);
  const { data: rawMyApplications } = useCollection<SocietyApplication>(myAppsQuery);
  const myApplications = useMemo(
    () => rawMyApplications?.filter((a) => a.societyId === societyId) || [],
    [rawMyApplications, societyId]
  );

  const eventsQuery = useMemoFirebase(() => {
    if (!user || !society) return null;
    return query(
      collection(firestore, `universities/${universityId}/events`),
      where('society', '==', society.name)
    );
  }, [firestore, universityId, society, user]);
  const { data: rawClubEvents } = useCollection<Event>(eventsQuery);
  const clubEvents = useMemo(
    () => rawClubEvents?.filter((e) => e.status === 'Published') || [],
    [rawClubEvents]
  );

  const [joinOpen, setJoinOpen] = useState(false);
  const [joinAnswers, setJoinAnswers] = useState<Record<number, string>>({});
  const [activeRole, setActiveRole] = useState<SocietyRole | null>(null);
  const [roleMotivation, setRoleMotivation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isUserLoading || (user && isLoading)) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading society profile...</div>;
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Sign In Required</CardTitle>
            <CardDescription>Please log in with your campus account to view society profiles and apply.</CardDescription>
            <Button className="mt-6 w-full" asChild><Link href="/login">Go to Log In</Link></Button>
          </Card>
        </main>
      </div>
    );
  }

  if (!society) {
    return notFound();
  }

  const isMember = user ? !!society.members?.[user.uid] : false;
  const isFollowing = userProfile?.followedSocieties?.includes(society.name) || false;
  const membershipApp = myApplications?.find((a) => a.type === 'membership');
  const questions =
    society.membershipQuestions && society.membershipQuestions.length > 0
      ? society.membershipQuestions
      : ['Why do you want to join this organization?', 'What skills or experiences would you like to contribute?'];

  const handleToggleFollow = async () => {
    if (!user) return;
    try {
      const next = isFollowing
        ? (userProfile?.followedSocieties || []).filter((s) => s !== society.name)
        : arrayUnion(society.name);
      await updateDoc(doc(firestore, 'users', user.uid), { followedSocieties: next });
      toast({ title: isFollowing ? 'Unfollowed' : 'Following Club', description: `Updates from ${society.name} will be prioritized in your news feed.` });
    } catch (error: any) {
      console.error('Failed to follow society:', error);
      toast({ title: 'Action Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleSubmitMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      const answers = questions.map((q, idx) => ({ question: q, answer: joinAnswers[idx] || '' }));
      await addDoc(collection(firestore, `universities/${universityId}/societyApplications`), {
        societyId,
        societyName: society.name,
        userId: user.uid,
        userName: userProfile?.name || user.displayName || 'Student',
        userEmail: userProfile?.email || user.email || '',
        type: 'membership',
        answers,
        status: 'Pending',
        createdAt: serverTimestamp(),
      });
      toast({ title: 'Application Submitted', description: `Your request to join ${society.name} is pending review.` });
      setJoinOpen(false);
    } catch (error: any) {
      console.error('Membership application failed:', error);
      toast({ title: 'Submission Failed', description: error.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeRole) return;
    setSubmitting(true);
    try {
      await addDoc(collection(firestore, `universities/${universityId}/societyApplications`), {
        societyId,
        societyName: society.name,
        userId: user.uid,
        userName: userProfile?.name || user.displayName || 'Student',
        userEmail: userProfile?.email || user.email || '',
        type: 'recruitment',
        roleId: activeRole.id,
        roleTitle: activeRole.title,
        answers: [{ question: `Why are you applying for ${activeRole.title}?`, answer: roleMotivation }],
        status: 'Pending',
        createdAt: serverTimestamp(),
      });
      toast({ title: 'Role Application Sent', description: `Applied for ${activeRole.title}. Track status under Your Applications.` });
      setActiveRole(null);
      setRoleMotivation('');
    } catch (error: any) {
      console.error('Role application failed:', error);
      toast({ title: 'Submission Failed', description: error.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 p-4 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" asChild>
              <Link href="/societies"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <span className="text-primary">{society.category || 'Student Society'}</span>
                <span>·</span>
                <span className="tabular-nums">{society.memberCount} Members</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-headline font-bold">{society.name}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleToggleFollow}>
              {isFollowing ? 'Following' : 'Follow Updates'}
            </Button>
            {isMember ? (
              <Button size="sm" variant="secondary" disabled>
                <CheckCircle className="h-4 w-4 mr-1.5" /> Active Member
              </Button>
            ) : membershipApp ? (
              <Button size="sm" variant="outline" disabled>
                Application: {membershipApp.status}
              </Button>
            ) : (
              <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
                <DialogTrigger asChild>
                  <Button size="sm"><UserPlus className="h-4 w-4 mr-1.5" /> Apply to Join</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Apply for {society.name} Membership</DialogTitle>
                    <DialogDescription>Answer the club&apos;s onboarding questions for committee review.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmitMembership} className="space-y-4">
                    {questions.map((q, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <Label>{q}</Label>
                        <Textarea
                          required
                          rows={2}
                          value={joinAnswers[idx] || ''}
                          onChange={(e) => setJoinAnswers({ ...joinAnswers, [idx]: e.target.value })}
                        />
                      </div>
                    ))}
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setJoinOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={submitting}>{submitting ? 'Sending...' : 'Submit Application'}</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Hero Banner + Mission & History */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="overflow-hidden border">
              <div className="relative h-64 bg-muted">
                <Image
                  src={society.logoUrl || '/images/society-robotics.jpg'}
                  alt={society.name}
                  fill
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <CardContent className="p-6 space-y-5">
                <div>
                  <h2 className="text-base font-bold mb-1.5">About Us</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{society.description}</p>
                </div>
                {society.mission && (
                  <div className="pt-4 border-t">
                    <h3 className="text-sm font-bold flex items-center gap-1.5 mb-1.5"><Target className="h-4 w-4 text-primary" /> Mission</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{society.mission}</p>
                  </div>
                )}
                {society.history && (
                  <div className="pt-4 border-t">
                    <h3 className="text-sm font-bold flex items-center gap-1.5 mb-1.5"><History className="h-4 w-4 text-primary" /> History</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{society.history}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Open Recruitment Positions */}
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Briefcase className="h-4 w-4 text-primary" /> Open Club Leadership &amp; Recruitment Roles</CardTitle>
                <CardDescription>Apply for committee positions and project leads.</CardDescription>
              </CardHeader>
              <CardContent className="divide-y">
                {openRoles && openRoles.length > 0 ? (
                  openRoles.map((role) => {
                    const alreadyApplied = myApplications?.find((a) => a.roleId === role.id);
                    return (
                      <div key={role.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm">{role.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {role.department || 'General'} {role.deadline ? `· Deadline ${role.deadline}` : ''}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">{role.description}</p>
                        </div>
                        {alreadyApplied ? (
                          <span className="text-xs font-semibold text-primary shrink-0">Status: {alreadyApplied.status}</span>
                        ) : (
                          <Button size="sm" variant="outline" className="shrink-0" onClick={() => setActiveRole(role)}>
                            Apply Role
                          </Button>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-muted-foreground py-6 text-center">No open leadership positions at the moment.</p>
                )}
              </CardContent>
            </Card>

            {/* Photo Gallery */}
            {society.galleryUrls && society.galleryUrls.length > 0 && (
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Photo Gallery</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {society.galleryUrls.map((url, idx) => (
                    <div key={idx} className="relative h-32 rounded-md overflow-hidden border bg-muted">
                      <Image src={url} alt={`${society.name} photo ${idx + 1}`} fill className="object-cover" referrerPolicy="no-referrer" />
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Sidebar: Leadership, Achievements, Socials & Events */}
          <div className="space-y-6">
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Leadership Team</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {society.leadership && society.leadership.length > 0 ? (
                  society.leadership.map((leader, i) => (
                    <div key={i} className="py-2.5 first:pt-0 last:pb-0 text-sm">
                      <p className="font-medium">{leader.name}</p>
                      <p className="text-xs text-muted-foreground">{leader.role}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">Executive board listing coming soon.</p>
                )}
              </CardContent>
            </Card>

            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Award className="h-4 w-4 text-primary" /> Achievements</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-muted-foreground">
                {society.achievements && society.achievements.length > 0 ? (
                  society.achievements.map((ach, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-primary font-bold">·</span>
                      <span>{ach}</span>
                    </div>
                  ))
                ) : (
                  <p>No awards logged yet.</p>
                )}
              </CardContent>
            </Card>

            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Globe className="h-4 w-4 text-primary" /> Connect</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {society.socialLinks?.website && (
                  <a href={society.socialLinks.website} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between py-1 text-primary hover:underline">
                    Website <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {society.socialLinks?.instagram && (
                  <a href={society.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between py-1 text-primary hover:underline">
                    Instagram <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {society.socialLinks?.linkedin && (
                  <a href={society.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between py-1 text-primary hover:underline">
                    LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {society.socialLinks?.discord && (
                  <a href={society.socialLinks.discord} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between py-1 text-primary hover:underline">
                    Discord Server <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {!society.socialLinks?.website && !society.socialLinks?.instagram && !society.socialLinks?.linkedin && !society.socialLinks?.discord && (
                  <p className="text-muted-foreground">No external links added.</p>
                )}
              </CardContent>
            </Card>

            {clubEvents && clubEvents.length > 0 && (
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Upcoming Club Events</CardTitle>
                </CardHeader>
                <CardContent className="divide-y">
                  {clubEvents.map((ev) => (
                    <div key={ev.id} className="py-2.5 first:pt-0 last:pb-0 text-sm">
                      <Link href={`/events/${ev.id}`} className="font-medium hover:text-primary">{ev.title}</Link>
                      <ClientOnly>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {ev.date?.toDate ? format(ev.date.toDate(), 'MMM d, yyyy') : ''}
                        </p>
                      </ClientOnly>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Recruitment Role Application Dialog */}
        <Dialog open={!!activeRole} onOpenChange={(o) => !o && setActiveRole(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Apply: {activeRole?.title}</DialogTitle>
              <DialogDescription>{society.name} · {activeRole?.requirements || 'Open to all enrolled students'}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleApplyRole} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Why are you interested in this role &amp; relevant experience?</Label>
                <Textarea required rows={4} value={roleMotivation} onChange={(e) => setRoleMotivation(e.target.value)} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setActiveRole(null)}>Cancel</Button>
                <Button type="submit" disabled={submitting}>
                  <Send className="h-4 w-4 mr-1.5" /> {submitting ? 'Submitting...' : 'Submit Role Application'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
