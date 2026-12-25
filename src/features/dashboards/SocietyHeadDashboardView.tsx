'use client';

import { AppHeader } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Users, Calendar, PlusCircle, UserPlus, Check, X, Briefcase, Save } from 'lucide-react';
import Link from 'next/link';
import { type Event, type Society, type SocietyApplication, type SocietyRole } from '@/types/campus';
import { format } from 'date-fns';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { ClientOnly } from '@/components/ClientOnly';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { addDoc, collection, doc, query, serverTimestamp, updateDoc, where, limit } from 'firebase/firestore';
import { dispatchAppNotification } from '@/lib/services/notifications';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

export function SocietyHeadDashboardView() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile: userProfile, universityId, isLoading: isUserLoading } = useActiveCampus();

  const [activeTab, setActiveTab] = useState('overview');
  const [societyName, setSocietyName] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const t = new URLSearchParams(window.location.search).get('tab');
      if (t && ['overview', 'profile', 'applications', 'recruitment'].includes(t)) {
        setActiveTab(t);
      }
    }
  }, []);

  useEffect(() => {
    if (userProfile?.societyName) {
      setSocietyName(userProfile.societyName);
    }
  }, [userProfile]);

  const societiesQuery = useMemoFirebase(
    () =>
      user && societyName
        ? query(collection(firestore, `universities/${universityId}/societies`), where('name', '==', societyName))
        : user
        ? query(collection(firestore, `universities/${universityId}/societies`), limit(1))
        : null,
    [firestore, universityId, societyName, user]
  );
  const { data: societies, isLoading: isSocietyLoading } = useCollection<Society>(societiesQuery);
  const society = societies?.[0];

  const societyEventsQuery = useMemoFirebase(
    () =>
      user && society
        ? query(collection(firestore, `universities/${universityId}/events`), where('society', '==', society.name), limit(10))
        : null,
    [firestore, universityId, society, user]
  );
  const { data: societyEvents } = useCollection<Event>(societyEventsQuery);

  const applicationsQuery = useMemoFirebase(
    () =>
      user && society
        ? query(collection(firestore, `universities/${universityId}/societyApplications`), where('societyId', '==', society.id))
        : null,
    [firestore, universityId, society, user]
  );
  const { data: applications } = useCollection<SocietyApplication>(applicationsQuery);

  const rolesQuery = useMemoFirebase(
    () =>
      user && society
        ? query(collection(firestore, `universities/${universityId}/societyRoles`), where('societyId', '==', society.id))
        : null,
    [firestore, universityId, society, user]
  );
  const { data: clubRoles } = useCollection<SocietyRole>(rolesQuery);

  const [mission, setMission] = useState('');
  const [history, setHistory] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [instagram, setInstagram] = useState('');
  const [questionsText, setQuestionsText] = useState('');
  const [achievementsText, setAchievementsText] = useState('');

  const [roleTitle, setRoleTitle] = useState('');
  const [roleDept, setRoleDept] = useState('Operations');
  const [roleDeadline, setRoleDeadline] = useState('');
  const [roleDesc, setRoleDesc] = useState('');

  const [schedulingApp, setSchedulingApp] = useState<SocietyApplication | null>(null);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLoc, setInterviewLoc] = useState('Student Union Room 204');

  useEffect(() => {
    if (society) {
      setDescription(society.description || '');
      setMission(society.mission || '');
      setHistory(society.history || '');
      setWebsite(society.socialLinks?.website || '');
      setInstagram(society.socialLinks?.instagram || '');
      setQuestionsText((society.membershipQuestions || []).join('\n'));
      setAchievementsText((society.achievements || []).join('\n'));
    }
  }, [society]);

  const handleSaveSocietyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!society) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/societies`, society.id), {
        description,
        mission,
        history,
        socialLinks: {
          ...society.socialLinks,
          website,
          instagram,
        },
        membershipQuestions: questionsText.split('\n').map((q) => q.trim()).filter(Boolean),
        achievements: achievementsText.split('\n').map((a) => a.trim()).filter(Boolean),
      });
      toast({ title: 'Organization Profile Saved', description: 'Changes are live on your public society page.' });
    } catch (error: any) {
      console.error('Failed to update society profile:', error);
      toast({ title: 'Save Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleApplicationDecision = async (app: SocietyApplication, status: 'Accepted' | 'Rejected' | 'Shortlisted') => {
    if (!app.id || !society) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/societyApplications`, app.id), { status });

      if (status === 'Accepted' && app.type === 'membership') {
        await updateDoc(doc(firestore, `universities/${universityId}/societies`, society.id), {
          [`members.${app.userId}`]: 'member',
          memberCount: (society.memberCount || 0) + 1,
        });
      }

      await dispatchAppNotification(
        firestore,
        universityId,
        {
          userId: app.userId,
          title: `${society.name}: Application ${status}`,
          message:
            app.type === 'recruitment'
              ? `Your application for ${app.roleTitle} has been marked as ${status}.`
              : `Your membership application to ${society.name} has been ${status.toLowerCase()}.`,
          type: 'society',
          link: `/societies/${society.id}`,
          channel: 'in-app',
        },
        {
          emailTo: app.userEmail,
          emailSubject: `${society.name} Application Update: ${status}`,
        }
      );

      toast({ title: `Application ${status}`, description: `${app.userName} has been notified.` });
    } catch (error: any) {
      console.error('Failed to update society application:', error);
      toast({ title: 'Action Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingApp?.id || !society) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/societyApplications`, schedulingApp.id), {
        status: 'Interview Scheduled',
        interviewDate,
        interviewLocation: interviewLoc,
      });
      await dispatchAppNotification(
        firestore,
        universityId,
        {
          userId: schedulingApp.userId,
          title: `Interview Scheduled: ${schedulingApp.roleTitle || society.name}`,
          message: `Scheduled for ${interviewDate} at ${interviewLoc}.`,
          type: 'society',
          link: `/societies/${society.id}`,
          channel: 'in-app',
        },
        { emailTo: schedulingApp.userEmail, emailSubject: `Interview Invitation — ${society.name}` }
      );
      toast({ title: 'Interview Scheduled', description: `${schedulingApp.userName} notified.` });
      setSchedulingApp(null);
    } catch (error: any) {
      console.error('Failed to schedule club interview:', error);
      toast({ title: 'Scheduling Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handlePostRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!society || !roleTitle.trim()) return;
    try {
      await addDoc(collection(firestore, `universities/${universityId}/societyRoles`), {
        societyId: society.id,
        societyName: society.name,
        title: roleTitle.trim(),
        department: roleDept,
        deadline: roleDeadline,
        description: roleDesc.trim(),
        status: 'Open',
        createdAt: serverTimestamp(),
      });
      setRoleTitle('');
      setRoleDesc('');
      setRoleDeadline('');
      toast({ title: 'Recruitment Role Published', description: 'Students can now apply on your society page.' });
    } catch (error: any) {
      console.error('Failed to post recruitment role:', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleMemberRoleChange = async (memberId: string, newRole: 'owner' | 'admin' | 'officer' | 'member') => {
    if (!society) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/societies`, society.id), {
        [`members.${memberId}`]: newRole,
      });
      toast({ title: 'Member Role Updated', description: `Assigned role: ${newRole}.` });
    } catch (error: any) {
      console.error('Failed to update member role:', error);
      toast({ title: 'Update Failed', description: error.message, variant: 'destructive' });
    }
  };

  if (isUserLoading || isSocietyLoading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading Society Console...</div>;
  }

  const membershipApps = applications?.filter((a) => a.type === 'membership') || [];
  const recruitmentApps = applications?.filter((a) => a.type === 'recruitment') || [];
  const pendingCount = applications?.filter((a) => a.status === 'Pending').length || 0;

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 md:p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-headline font-bold">{society?.name || 'Society Console'}</h1>
            <p className="text-sm text-muted-foreground">Manage organization profile, membership requests, roster, and club recruitment.</p>
          </div>
          <div className="flex items-center gap-2">
            {society && (
              <Button variant="outline" asChild>
                <Link href={`/societies/${society.id}`}>View Public Profile</Link>
              </Button>
            )}
            <Button asChild>
              <Link href="/events/create"><PlusCircle className="mr-2 h-4 w-4" /> Create Club Event</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{society?.memberCount || 0}</div></CardContent>
          </Card>
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Club Events</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{societyEvents?.length || 0}</div></CardContent>
          </Card>
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending Reviews</CardTitle>
              <UserPlus className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{pendingCount}</div></CardContent>
          </Card>
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Open Roles</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{clubRoles?.filter((r) => r.status === 'Open').length || 0}</div></CardContent>
          </Card>
        </div>

        {!society ? (
          <Card className="border p-8 text-center">
            <CardTitle className="text-lg mb-2">No Organization Linked</CardTitle>
            <CardDescription className="mb-4">Register your society in the directory to begin managing members and recruitment.</CardDescription>
            <Button asChild><Link href="/societies">Go to Societies Directory</Link></Button>
          </Card>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList>
              <TabsTrigger value="overview">Events &amp; Roster</TabsTrigger>
              <TabsTrigger value="applications" className="tabular-nums">Membership Requests ({membershipApps.length})</TabsTrigger>
              <TabsTrigger value="recruitment" className="tabular-nums">Recruitment ({recruitmentApps.length})</TabsTrigger>
              <TabsTrigger value="profile">Profile Editor</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-6 grid md:grid-cols-2 gap-6">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Recent Club Events</CardTitle>
                </CardHeader>
                <CardContent className="divide-y">
                  {societyEvents?.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-sm">
                      <div>
                        <p className="font-medium">{ev.title}</p>
                        <ClientOnly>
                          <p className="text-xs text-muted-foreground tabular-nums">{ev.date?.toDate ? format(ev.date.toDate(), 'MMM d, yyyy') : ''}</p>
                        </ClientOnly>
                      </div>
                      <Button size="sm" variant="outline" asChild><Link href={`/events/${ev.id}`}>Manage</Link></Button>
                    </div>
                  ))}
                  {!societyEvents?.length && <p className="text-xs text-muted-foreground py-6 text-center">No events created for this club yet.</p>}
                </CardContent>
              </Card>

              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Member Roster &amp; Roles</CardTitle>
                  <CardDescription>Assign officer, admin, or member permissions.</CardDescription>
                </CardHeader>
                <CardContent className="divide-y">
                  {Object.entries(society.members || {}).map(([uid, role]) => (
                    <div key={uid} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm">
                      <span className="font-mono text-xs truncate max-w-[180px]">{uid}</span>
                      <Select value={role} onValueChange={(v: any) => handleMemberRoleChange(uid, v)}>
                        <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="owner">Owner</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="officer">Officer</SelectItem>
                          <SelectItem value="member">Member</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="applications" className="mt-6">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Membership Applications</CardTitle>
                  <CardDescription>Approve or decline students applying to join {society.name}.</CardDescription>
                </CardHeader>
                <CardContent className="divide-y">
                  {membershipApps.length > 0 ? (
                    membershipApps.map((app) => (
                      <div key={app.id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <p className="font-semibold text-sm">{app.userName} <span className="font-normal text-muted-foreground">· {app.userEmail}</span></p>
                          <p className="text-xs font-medium text-primary">Status: {app.status}</p>
                          {app.answers.map((ans, idx) => (
                            <p key={idx} className="text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">{ans.question}</span> {ans.answer}
                            </p>
                          ))}
                        </div>
                        {app.status === 'Pending' && (
                          <div className="flex gap-2 shrink-0">
                            <Button size="sm" variant="outline" onClick={() => handleApplicationDecision(app, 'Accepted')}>
                              <Check className="h-4 w-4 mr-1 text-green-600" /> Approve
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleApplicationDecision(app, 'Rejected')}>
                              <X className="h-4 w-4 mr-1 text-destructive" /> Decline
                            </Button>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground py-8 text-center">No membership applications submitted yet.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="recruitment" className="mt-6 grid lg:grid-cols-3 gap-6">
              <Card className="border h-fit">
                <CardHeader>
                  <CardTitle className="text-base">Post Club Position</CardTitle>
                  <CardDescription>Recruit committee leads and coordinators.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handlePostRole} className="space-y-3">
                    <div className="space-y-1">
                      <Label>Role Title</Label>
                      <Input required value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. Technical Workshop Lead" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label>Team</Label>
                        <Input value={roleDept} onChange={(e) => setRoleDept(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>Deadline</Label>
                        <Input type="date" value={roleDeadline} onChange={(e) => setRoleDeadline(e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Responsibilities</Label>
                      <Textarea required rows={3} value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} />
                    </div>
                    <Button type="submit" className="w-full">Post Role</Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2 border">
                <CardHeader>
                  <CardTitle className="text-base">Recruitment Pipeline</CardTitle>
                  <CardDescription>Shortlist applicants, schedule interviews, and send decisions.</CardDescription>
                </CardHeader>
                <CardContent className="divide-y">
                  {recruitmentApps.length > 0 ? (
                    recruitmentApps.map((app) => (
                      <div key={app.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm">{app.userName} · <span className="text-primary">{app.roleTitle}</span></p>
                            <p className="text-xs text-muted-foreground">
                              {app.userEmail} · Stage: <span className="font-semibold text-foreground">{app.status}</span>
                              {app.interviewDate ? ` · Interview: ${app.interviewDate} (${app.interviewLocation})` : ''}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => handleApplicationDecision(app, 'Shortlisted')}>Shortlist</Button>
                            <Button size="sm" variant="outline" onClick={() => setSchedulingApp(app)}>Schedule Interview</Button>
                            <Button size="sm" variant="default" onClick={() => handleApplicationDecision(app, 'Accepted')}>Accept</Button>
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleApplicationDecision(app, 'Rejected')}>Reject</Button>
                          </div>
                        </div>
                        {app.answers[0] && <p className="text-xs text-muted-foreground">{app.answers[0].answer}</p>}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground py-8 text-center">No recruitment candidates yet.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="profile" className="mt-6">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Edit Public Organization Profile</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveSocietyProfile} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label>Description</Label>
                      <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Mission Statement</Label>
                        <Textarea rows={3} value={mission} onChange={(e) => setMission(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Club History</Label>
                        <Textarea rows={3} value={history} onChange={(e) => setHistory(e.target.value)} />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Achievements (one per line)</Label>
                        <Textarea rows={3} value={achievementsText} onChange={(e) => setAchievementsText(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Custom Membership Questions (one per line)</Label>
                        <Textarea rows={3} value={questionsText} onChange={(e) => setQuestionsText(e.target.value)} />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Website URL</Label>
                        <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Instagram URL</Label>
                        <Input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/..." />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit"><Save className="h-4 w-4 mr-2" /> Save Organization Profile</Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        <Dialog open={!!schedulingApp} onOpenChange={(o) => !o && setSchedulingApp(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule Recruitment Interview</DialogTitle>
              <DialogDescription>Applicant: {schedulingApp?.userName} ({schedulingApp?.roleTitle})</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleScheduleInterview} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Interview Date &amp; Time</Label>
                <Input type="datetime-local" required value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Room or Video Link</Label>
                <Input required value={interviewLoc} onChange={(e) => setInterviewLoc(e.target.value)} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setSchedulingApp(null)}>Cancel</Button>
                <Button type="submit">Send Interview Invite</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
