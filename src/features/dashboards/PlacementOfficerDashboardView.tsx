'use client';

import { AppHeader } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Briefcase, Building2, Users, PlusCircle, UserCheck, Calendar } from 'lucide-react';
import { DEFAULT_CAMPUS_IMAGES } from '@/lib/constants/campus';
import { useActiveCampus } from '@/lib/campus/use-active-campus';
import {
  type MockInterview,
  type Placement,
  type PlacementApplication,
} from '@/types/campus';
import { formatDistanceToNow } from 'date-fns';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { addDoc, collection, doc, limit, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ClientOnly } from '@/components/ClientOnly';
import { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { dispatchAppNotification } from '@/lib/services/notifications';

const PIPELINE_STAGES: PlacementApplication['status'][] = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Rejected'];

export function PlacementOfficerDashboardView() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { universityId } = useActiveCampus();

  const [activeTab, setActiveTab] = useState('postings');
  const [postOpen, setPostOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [location, setLocation] = useState('Remote / Hybrid');
  const [type, setType] = useState('Full-Time');
  const [salaryMin, setSalaryMin] = useState('80000');
  const [salaryMax, setSalaryMax] = useState('120000');
  const [deadline, setDeadline] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [requirements, setRequirements] = useState('');

  const [editingApp, setEditingApp] = useState<PlacementApplication | null>(null);
  const [appStatus, setAppStatus] = useState<PlacementApplication['status']>('Shortlisted');
  const [interviewDate, setInterviewDate] = useState('');
  const [feedback, setFeedback] = useState('');
  const [offerSalary, setOfferSalary] = useState('');
  const [offerLetterUrl, setOfferLetterUrl] = useState('');

  const [mockFeedbackMap, setMockFeedbackMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const t = new URLSearchParams(window.location.search).get('tab');
      if (t && ['postings', 'pipeline', 'interviews'].includes(t)) {
        setActiveTab(t);
      }
    }
  }, []);

  const placementsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/placements`), orderBy('postedDate', 'desc'), limit(25));
  }, [firestore, universityId, user]);
  const { data: jobs } = useCollection<Placement>(placementsQuery);

  const allApplicationsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/applications`));
  }, [firestore, universityId, user]);
  const { data: allApplications } = useCollection<PlacementApplication>(allApplicationsQuery);

  const mockInterviewsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/mockInterviews`));
  }, [firestore, universityId, user]);
  const { data: mockInterviews } = useCollection<MockInterview>(mockInterviewsQuery);

  const partnerCompaniesCount = useMemo(() => {
    if (!jobs) return 0;
    return new Set(jobs.map((j) => j.company)).size;
  }, [jobs]);

  const placementRate = useMemo(() => {
    if (!allApplications || allApplications.length === 0) return 0;
    const offered = allApplications.filter((a) => a.status === 'Offered').length;
    return Math.round((offered / allApplications.length) * 100);
  }, [allApplications]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(firestore, `universities/${universityId}/placements`), {
        title: title.trim(),
        company: company.trim(),
        companyLogo: DEFAULT_CAMPUS_IMAGES[3].url,
        companyDescription: companyDescription.trim(),
        department,
        location: location.trim(),
        type,
        salaryMin: Number(salaryMin) || 0,
        salaryMax: Number(salaryMax) || 0,
        salaryCurrency: 'USD',
        deadline,
        status: 'Open',
        requirements: requirements.trim(),
        postedDate: serverTimestamp(),
        universityId,
      });
      toast({ title: 'Opportunity Published', description: `${title} at ${company} is now live.` });
      setPostOpen(false);
      setTitle('');
      setCompany('');
      setCompanyDescription('');
      setRequirements('');
    } catch (error: any) {
      console.error('Failed to post placement opportunity:', error);
      toast({ title: 'Error Posting Job', description: error.message, variant: 'destructive' });
    }
  };

  const openAppPipelineModal = (app: PlacementApplication) => {
    setEditingApp(app);
    setAppStatus(app.status);
    setInterviewDate(app.interviewDate || '');
    setFeedback(app.feedback || '');
    setOfferSalary(app.offerSalary || '');
    setOfferLetterUrl(app.offerLetterUrl || '');
  };

  const handleUpdateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp?.id) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/applications`, editingApp.id), {
        status: appStatus,
        interviewDate,
        feedback,
        offerSalary,
        offerLetterUrl,
      });

      await dispatchAppNotification(
        firestore,
        universityId,
        {
          userId: editingApp.userId,
          title: `Placement Update: ${editingApp.jobTitle}`,
          message: `Application status updated to ${appStatus}${interviewDate ? ` (Interview: ${interviewDate})` : ''}.`,
          type: 'placement',
          link: '/placements',
          channel: 'in-app',
        },
        { emailTo: editingApp.userEmail, emailSubject: `Application Status: ${editingApp.jobTitle}` }
      );

      toast({ title: 'Pipeline Updated', description: `${editingApp.userName} moved to ${appStatus}.` });
      setEditingApp(null);
    } catch (error: any) {
      console.error('Failed to update application pipeline:', error);
      toast({ title: 'Update Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleCompleteMock = async (mock: MockInterview) => {
    if (!mock.id) return;
    const notes = mockFeedbackMap[mock.id] || 'Strong communication and clear problem structuring.';
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/mockInterviews`, mock.id), {
        status: 'Completed',
        feedback: notes,
      });
      await dispatchAppNotification(firestore, universityId, {
        userId: mock.studentId,
        title: 'Mock Interview Feedback Posted',
        message: `Feedback for your ${mock.topic} session is ready.`,
        type: 'placement',
        link: '/placements',
        channel: 'in-app',
      });
      toast({ title: 'Feedback Saved', description: `${mock.studentName} has been notified.` });
    } catch (error: any) {
      console.error('Failed to complete mock interview:', error);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 md:p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-headline font-bold">Placement Officer Console</h1>
            <p className="text-sm text-muted-foreground">Manage corporate jobs, application stages, interviews, and offers.</p>
          </div>
          <Dialog open={postOpen} onOpenChange={setPostOpen}>
            <DialogTrigger asChild>
              <Button><PlusCircle className="mr-2 h-4 w-4" /> Post Opportunity</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Post Job or Internship</DialogTitle>
                <DialogDescription>Publish a verified corporate opportunity to the student Placement Hub.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateJob} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Job Title</Label>
                    <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Software Engineer Intern" />
                  </div>
                  <div className="space-y-1">
                    <Label>Company</Label>
                    <Input required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Acme Engineering" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label>Department</Label>
                    <Select value={department} onValueChange={setDepartment}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Computer Science">Computer Science</SelectItem>
                        <SelectItem value="Electrical">Electrical</SelectItem>
                        <SelectItem value="Mechanical">Mechanical</SelectItem>
                        <SelectItem value="Business">Business</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Type</Label>
                    <Select value={type} onValueChange={setType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Full-Time">Full-Time</SelectItem>
                        <SelectItem value="Internship">Internship</SelectItem>
                        <SelectItem value="Part-Time">Part-Time</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Location</Label>
                    <Input required value={location} onChange={(e) => setLocation(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label>Min Salary ($)</Label>
                    <Input type="number" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} className="tabular-nums" />
                  </div>
                  <div className="space-y-1">
                    <Label>Max Salary ($)</Label>
                    <Input type="number" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} className="tabular-nums" />
                  </div>
                  <div className="space-y-1">
                    <Label>Deadline</Label>
                    <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Company Description</Label>
                  <Textarea rows={2} value={companyDescription} onChange={(e) => setCompanyDescription(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Role Requirements</Label>
                  <Textarea rows={2} value={requirements} onChange={(e) => setRequirements(e.target.value)} />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setPostOpen(false)}>Cancel</Button>
                  <Button type="submit">Publish Listing</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Listings</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{jobs?.length || 0}</div></CardContent>
          </Card>
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Applicants</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{allApplications?.length || 0}</div></CardContent>
          </Card>
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Partner Companies</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{partnerCompaniesCount}</div></CardContent>
          </Card>
          <Card className="border">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Offer Conversion</CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold tabular-nums">{placementRate}%</div></CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList>
            <TabsTrigger value="postings">Job Postings</TabsTrigger>
            <TabsTrigger value="pipeline" className="tabular-nums">Candidate Pipeline ({allApplications?.length || 0})</TabsTrigger>
            <TabsTrigger value="interviews" className="tabular-nums">Mock Interviews ({mockInterviews?.length || 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="postings" className="mt-6">
            <Card className="border">
              <CardHeader><CardTitle className="text-base">Published Job &amp; Internship Opportunities</CardTitle></CardHeader>
              <CardContent className="divide-y">
                {jobs?.map((job) => (
                  <div key={job.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold">{job.title} · <span className="text-primary">{job.company}</span></p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {job.department || 'All'} · {job.location} · {job.type} ·{' '}
                        <ClientOnly>
                          {job.postedDate?.toDate ? formatDistanceToNow(job.postedDate.toDate(), { addSuffix: true }) : ''}
                        </ClientOnly>
                      </p>
                    </div>
                    <div className="text-xs font-medium tabular-nums">
                      {allApplications?.filter((a) => a.placementId === job.id).length || 0} Applicants
                    </div>
                  </div>
                ))}
                {!jobs?.length && <p className="text-center py-8 text-xs text-muted-foreground">No jobs posted yet.</p>}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pipeline" className="mt-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {PIPELINE_STAGES.map((stage) => {
                const items = allApplications?.filter((a) => a.status === stage) || [];
                return (
                  <Card key={stage} className="border">
                    <CardHeader className="pb-3 border-b">
                      <CardTitle className="text-sm flex items-center justify-between">
                        <span>{stage}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{items.length}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 space-y-2.5">
                      {items.map((app) => (
                        <div key={app.id} className="border rounded-md p-2.5 text-xs space-y-1.5 bg-card">
                          <p className="font-semibold truncate">{app.userName}</p>
                          <p className="text-muted-foreground truncate">{app.jobTitle}</p>
                          {app.offerSalary && <p className="text-green-600 dark:text-green-400 font-medium tabular-nums">{app.offerSalary}</p>}
                          <Button size="sm" variant="outline" className="w-full h-7 text-xs" onClick={() => openAppPipelineModal(app)}>
                            Manage Stage
                          </Button>
                        </div>
                      ))}
                      {items.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Empty</p>}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="interviews" className="mt-6">
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> Scheduled Mock Interviews</CardTitle>
                <CardDescription>Record feedback for student mock interview sessions.</CardDescription>
              </CardHeader>
              <CardContent className="divide-y">
                {mockInterviews && mockInterviews.length > 0 ? (
                  mockInterviews.map((mock) => (
                    <div key={mock.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <p className="font-semibold">{mock.studentName} · {mock.topic}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">{mock.scheduledAt} · Target: {mock.targetCompany}</p>
                        </div>
                        <span className="text-xs font-semibold">{mock.status}</span>
                      </div>
                      {mock.status === 'Scheduled' ? (
                        <div className="flex gap-2">
                          <Input
                            placeholder="Write interviewer feedback..."
                            value={mockFeedbackMap[mock.id!] || ''}
                            onChange={(e) => setMockFeedbackMap({ ...mockFeedbackMap, [mock.id!]: e.target.value })}
                          />
                          <Button size="sm" onClick={() => handleCompleteMock(mock)}>Complete &amp; Send</Button>
                        </div>
                      ) : (
                        mock.feedback && <p className="text-xs text-muted-foreground">Feedback: {mock.feedback}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-center py-8 text-xs text-muted-foreground">No mock interviews booked yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={!!editingApp} onOpenChange={(o) => !o && setEditingApp(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Manage Candidate: {editingApp?.userName}</DialogTitle>
              <DialogDescription>{editingApp?.jobTitle} ({editingApp?.userEmail})</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateApplication} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Pipeline Stage</Label>
                <Select value={appStatus} onValueChange={(v: PlacementApplication['status']) => setAppStatus(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PIPELINE_STAGES.map((st) => <SelectItem key={st} value={st}>{st}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Interview Date &amp; Time</Label>
                <Input type="datetime-local" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Interviewer Feedback</Label>
                <Textarea rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Assessment notes..." />
              </div>
              {appStatus === 'Offered' && (
                <div className="grid grid-cols-2 gap-3 pt-2 border-t">
                  <div className="space-y-1.5">
                    <Label>Offer Package</Label>
                    <Input value={offerSalary} onChange={(e) => setOfferSalary(e.target.value)} placeholder="$115,000 / yr" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Offer Letter URL</Label>
                    <Input value={offerLetterUrl} onChange={(e) => setOfferLetterUrl(e.target.value)} placeholder="https://..." />
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingApp(null)}>Cancel</Button>
                <Button type="submit">Save &amp; Notify Student</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
