'use client';

import { AppHeader } from '@/components/layout/header';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Building2,
  Briefcase,
  PlusCircle,
  Search,
  Calendar,
  FileText,
  Video,
  VideoOff,
  Play,
  Square,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { DEFAULT_CAMPUS_IMAGES } from '@/lib/constants/campus';
import {
  type MockInterview,
  type Placement,
  type PlacementApplication,
} from '@/types/campus';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDistanceToNow } from 'date-fns';
import { ClientOnly } from '@/components/ClientOnly';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy, addDoc, serverTimestamp, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

const PRACTICE_PROMPTS = [
  'Walk me through a complex technical or team project from architecture to deployment.',
  'Describe a time you resolved a disagreement within an engineering or club team.',
  'Design a scalable campus event ticketing and QR verification service.',
  'Tell me about a failure or missed deadline and what changed in your process afterward.',
];

export default function PlacementsPage() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile, universityId } = useActiveCampus();

  const placementsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/placements`), orderBy('postedDate', 'desc'));
  }, [firestore, universityId, user]);
  const { data: jobs, isLoading } = useCollection<Placement>(placementsQuery);

  const myAppsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/applications`), where('userId', '==', user.uid));
  }, [firestore, universityId, user]);
  const { data: myApplications } = useCollection<PlacementApplication>(myAppsQuery);

  const myMockQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/mockInterviews`), where('studentId', '==', user.uid));
  }, [firestore, universityId, user]);
  const { data: mockInterviews } = useCollection<MockInterview>(myMockQuery);

  // Job Filters
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [minSalaryFilter, setMinSalaryFilter] = useState('0');
  const [selectedJob, setSelectedJob] = useState<Placement | null>(null);

  // Mock Interview Booking State
  const [mockCompany, setMockCompany] = useState('');
  const [mockTopic, setMockTopic] = useState('Behavioral & System Design');
  const [mockDate, setMockDate] = useState('');
  const [mockInterviewer, setMockInterviewer] = useState('Career Services Advisor');

  // Video Interview Practice Tool State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const [practiceNotes, setPracticeNotes] = useState('');

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const canManage = profile?.role === 'Placement Officer' || profile?.role === 'Admin' || profile?.role === 'SuperAdmin';

  const filteredJobs = useMemo(() => {
    if (!jobs) return [];
    const minSal = Number(minSalaryFilter) || 0;
    return jobs.filter((job) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q);
      const matchesDept = deptFilter === 'All' || !job.department || job.department === deptFilter;
      const matchesType = typeFilter === 'All' || job.type === typeFilter;
      const matchesLoc = locationFilter === 'All' || job.location.toLowerCase().includes(locationFilter.toLowerCase());
      const matchesSalary = minSal === 0 || (job.salaryMax || job.salaryMin || 0) >= minSal;
      return matchesSearch && matchesDept && matchesType && matchesLoc && matchesSalary;
    });
  }, [jobs, search, deptFilter, typeFilter, locationFilter, minSalaryFilter]);

  const handleApply = async (job: Placement) => {
    if (!user || !job.id) {
      toast({ title: 'Login Required', description: 'Please sign in to apply.', variant: 'destructive' });
      return;
    }
    if (myApplications?.some((a) => a.placementId === job.id)) {
      toast({ title: 'Already Applied', description: `You already submitted an application for ${job.title}.` });
      return;
    }

    try {
      await addDoc(collection(firestore, `universities/${universityId}/applications`), {
        userId: user.uid,
        userName: profile?.name || user.displayName || 'Student',
        userEmail: profile?.email || user.email || '',
        placementId: job.id,
        jobTitle: job.title,
        company: job.company,
        appliedDate: serverTimestamp(),
        status: 'Applied',
        universityId,
      });
      toast({ title: 'Application Submitted', description: `Applied for ${job.title} at ${job.company}.` });
      setSelectedJob(null);
    } catch (error: any) {
      console.error('Placement application failed:', error);
      toast({ title: 'Application Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleBookMockInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !mockDate) return;
    try {
      await addDoc(collection(firestore, `universities/${universityId}/mockInterviews`), {
        studentId: user.uid,
        studentName: profile?.name || user.displayName || 'Student',
        studentEmail: profile?.email || user.email || '',
        interviewerName: mockInterviewer,
        topic: mockTopic,
        targetCompany: mockCompany || 'General Industry',
        scheduledAt: mockDate,
        durationMinutes: 45,
        status: 'Scheduled',
        createdAt: serverTimestamp(),
      });
      toast({ title: 'Mock Interview Booked', description: `Session scheduled for ${mockDate}.` });
      setMockCompany('');
      setMockDate('');
    } catch (error: any) {
      console.error('Mock interview booking failed:', error);
      toast({ title: 'Booking Failed', description: error.message, variant: 'destructive' });
    }
  };

  const toggleCamera = async () => {
    if (cameraActive) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCameraActive(false);
      setTimerRunning(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch (error: any) {
      console.error('Webcam/mic access failed:', error);
      toast({
        title: 'Camera Access Unavailable',
        description: 'Allow camera and microphone permissions to use the live video practice studio.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 lg:p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-headline font-bold tracking-tight">Placement &amp; Career Hub</h1>
            <p className="text-sm text-muted-foreground mt-1">Job listings, application tracking, resume tools, and interview preparation.</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" asChild>
              <Link href="/profile?tab=career"><FileText className="mr-2 h-4 w-4" /> Resume &amp; Portfolio</Link>
            </Button>
            {canManage && (
              <Button asChild>
                <Link href="/dashboard/placement"><PlusCircle className="mr-2 h-4 w-4" /> Officer Console</Link>
              </Button>
            )}
          </div>
        </div>

        <Tabs defaultValue="board" className="w-full">
          <TabsList>
            <TabsTrigger value="board" className="tabular-nums">Job Board ({filteredJobs.length})</TabsTrigger>
            <TabsTrigger value="tracker" className="tabular-nums">My Applications ({myApplications?.length || 0})</TabsTrigger>
            <TabsTrigger value="prep">Interview Prep &amp; Mock Booking</TabsTrigger>
          </TabsList>

          {/* TAB 1: JOB BOARD WITH RICH FILTERING */}
          <TabsContent value="board" className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search title, company, location..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Select value={deptFilter} onValueChange={setDeptFilter}>
                <SelectTrigger><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Departments</SelectItem>
                  <SelectItem value="Computer Science">Computer Science</SelectItem>
                  <SelectItem value="Electrical">Electrical</SelectItem>
                  <SelectItem value="Mechanical">Mechanical</SelectItem>
                  <SelectItem value="Business">Business</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger><SelectValue placeholder="Role Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Role Types</SelectItem>
                  <SelectItem value="Full-Time">Full-Time</SelectItem>
                  <SelectItem value="Internship">Internship</SelectItem>
                  <SelectItem value="Part-Time">Part-Time</SelectItem>
                </SelectContent>
              </Select>
              <Select value={minSalaryFilter} onValueChange={setMinSalaryFilter}>
                <SelectTrigger><SelectValue placeholder="Salary Range" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Any Compensation</SelectItem>
                  <SelectItem value="60000">$60,000+ / yr</SelectItem>
                  <SelectItem value="90000">$90,000+ / yr</SelectItem>
                  <SelectItem value="120000">$120,000+ / yr</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Card className="border">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>Role &amp; Department</TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Location &amp; Type</TableHead>
                      <TableHead>Compensation</TableHead>
                      <TableHead>Deadline</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading && (
                      <TableRow><TableCell colSpan={6} className="text-center py-10 text-sm text-muted-foreground">Loading opportunities...</TableCell></TableRow>
                    )}
                    {filteredJobs.map((job) => {
                      const applied = myApplications?.find((a) => a.placementId === job.id);
                      const isClosed = job.status === 'Closed' || job.status === 'Filled';
                      return (
                        <TableRow key={job.id} className="hover:bg-muted/30">
                          <TableCell>
                            <button type="button" onClick={() => setSelectedJob(job)} className="text-left hover:text-primary font-semibold text-sm">
                              {job.title}
                            </button>
                            <div className="text-xs text-muted-foreground">{job.department || 'All Majors'}</div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm">
                              <Building2 className="h-4 w-4 text-primary shrink-0" />
                              <span className="font-medium">{job.company}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {job.location} · {job.type}
                          </TableCell>
                          <TableCell className="text-xs font-medium tabular-nums">
                            {job.salaryMin ? `$${job.salaryMin.toLocaleString()}${job.salaryMax ? `–$${job.salaryMax.toLocaleString()}` : '+'}` : 'Competitive'}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {job.deadline || (
                              <ClientOnly>
                                {job.postedDate?.toDate ? formatDistanceToNow(job.postedDate.toDate(), { addSuffix: true }) : 'Rolling'}
                              </ClientOnly>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {applied ? (
                              <span className="text-xs font-semibold text-primary">{applied.status}</span>
                            ) : (
                              <Button size="sm" variant="outline" disabled={isClosed} onClick={() => setSelectedJob(job)}>
                                {isClosed ? job.status : 'View & Apply'}
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {!isLoading && filteredJobs.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                          No job or internship listings match your filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: PLACEMENT APPLICATION TRACKER */}
          <TabsContent value="tracker" className="mt-6">
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base">My Application Pipeline</CardTitle>
                <CardDescription>Track interview schedules, recruiter feedback, and offer letters.</CardDescription>
              </CardHeader>
              <CardContent className="divide-y">
                {myApplications && myApplications.length > 0 ? (
                  myApplications.map((app) => (
                    <div key={app.id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-semibold text-sm">{app.jobTitle} · <span className="text-muted-foreground font-normal">{app.company || 'Partner'}</span></p>
                        <div className="text-xs text-muted-foreground flex flex-wrap gap-2 tabular-nums">
                          <span className="font-semibold text-primary">Stage: {app.status}</span>
                          {app.interviewDate && <span>· Interview: {app.interviewDate}</span>}
                          {app.offerSalary && <span>· Offer: {app.offerSalary}</span>}
                        </div>
                        {app.feedback && <p className="text-xs text-muted-foreground">Feedback: {app.feedback}</p>}
                      </div>
                      {app.offerLetterUrl && (
                        <Button size="sm" variant="outline" asChild>
                          <a href={app.offerLetterUrl} target="_blank" rel="noopener noreferrer">View Offer Letter</a>
                        </Button>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-center py-10 text-xs text-muted-foreground">You haven&apos;t applied to any roles yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: INTERVIEW PREP, MOCK BOOKING & VIDEO PRACTICE */}
          <TabsContent value="prep" className="mt-6 space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Mock Interview Booking */}
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> Book 1-on-1 Mock Interview</CardTitle>
                  <CardDescription>Reserve a practice session with Career Services or Alumni Mentors.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <form onSubmit={handleBookMockInterview} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Target Company</Label>
                        <Input placeholder="e.g. Target Company" value={mockCompany} onChange={(e) => setMockCompany(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>Focus Area</Label>
                        <Select value={mockTopic} onValueChange={setMockTopic}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Behavioral & System Design">Behavioral &amp; System Design</SelectItem>
                            <SelectItem value="Data Structures & Algorithms">DSA Live Coding</SelectItem>
                            <SelectItem value="Product & Case Study">Product &amp; Case Study</SelectItem>
                            <SelectItem value="Portfolio & Resume Review">Portfolio &amp; Resume Review</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Preferred Date &amp; Time</Label>
                        <Input type="datetime-local" required value={mockDate} onChange={(e) => setMockDate(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>Interviewer Track</Label>
                        <Select value={mockInterviewer} onValueChange={setMockInterviewer}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Career Services Advisor">Career Services Advisor</SelectItem>
                            <SelectItem value="Alumni Software Mentor">Alumni Software Mentor</SelectItem>
                            <SelectItem value="Faculty Placement Coach">Faculty Placement Coach</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button type="submit" className="w-full">Book Mock Session</Button>
                  </form>

                  <div className="border-t pt-4 space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your Upcoming Sessions</h3>
                    {mockInterviews && mockInterviews.length > 0 ? (
                      mockInterviews.map((m) => (
                        <div key={m.id} className="flex items-center justify-between border rounded-md p-2.5 text-xs">
                          <div>
                            <p className="font-semibold">{m.topic} ({m.targetCompany})</p>
                            <p className="text-muted-foreground tabular-nums">{m.scheduledAt} · {m.interviewerName}</p>
                            {m.feedback && <p className="text-primary mt-1">Feedback: {m.feedback}</p>}
                          </div>
                          <span className="font-semibold">{m.status}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground">No mock interviews booked yet.</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Video Practice Studio */}
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Video className="h-4 w-4 text-primary" /> Video Interview Practice Studio</CardTitle>
                  <CardDescription>Practice camera framing, pacing, and timed responses locally in your browser.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative aspect-video rounded-lg border bg-slate-950 overflow-hidden flex items-center justify-center">
                    <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`} />
                    {!cameraActive && (
                      <div className="text-center text-slate-400 space-y-2 p-4">
                        <VideoOff className="h-8 w-8 mx-auto opacity-60" />
                        <p className="text-xs">Camera is off. Enable camera &amp; mic to test your video interview setup.</p>
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 bg-black/75 text-white px-2.5 py-1 rounded text-xs font-mono tabular-nums">
                      {Math.floor(timerSeconds / 60)}:{String(timerSeconds % 60).padStart(2, '0')}
                    </div>
                  </div>

                  <div className="rounded-md border p-3 bg-muted/30 space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Prompt {promptIndex + 1} of {PRACTICE_PROMPTS.length}</span>
                      <button
                        type="button"
                        className="text-primary font-medium hover:underline"
                        onClick={() => {
                          setPromptIndex((prev) => (prev + 1) % PRACTICE_PROMPTS.length);
                          setTimerSeconds(120);
                          setTimerRunning(false);
                        }}
                      >
                        Next Prompt
                      </button>
                    </div>
                    <p className="text-sm font-medium">{PRACTICE_PROMPTS[promptIndex]}</p>
                  </div>

                  <div className="flex gap-2">
                    <Button type="button" variant="outline" className="flex-1" onClick={toggleCamera}>
                      {cameraActive ? <><VideoOff className="h-4 w-4 mr-1.5" /> Stop Camera</> : <><Video className="h-4 w-4 mr-1.5" /> Start Camera</>}
                    </Button>
                    <Button
                      type="button"
                      variant={timerRunning ? 'destructive' : 'default'}
                      className="flex-1"
                      onClick={() => {
                        if (timerSeconds === 0) setTimerSeconds(120);
                        setTimerRunning(!timerRunning);
                      }}
                    >
                      {timerRunning ? <><Square className="h-4 w-4 mr-1.5" /> Pause Timer</> : <><Play className="h-4 w-4 mr-1.5" /> Start 2m Timer</>}
                    </Button>
                  </div>

                  <Textarea
                    rows={2}
                    placeholder="Jot down bullet points or pacing notes for self-review..."
                    value={practiceNotes}
                    onChange={(e) => setPracticeNotes(e.target.value)}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Company-Specific Prep Guides */}
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" /> Partner Interview Preparation Guides</CardTitle>
                <CardDescription>Preparation highlights generated from active campus recruiting postings.</CardDescription>
              </CardHeader>
              <CardContent className="grid md:grid-cols-3 gap-4">
                {jobs && jobs.length > 0 ? (
                  jobs.slice(0, 6).map((job) => (
                    <div key={job.id} className="border rounded-lg p-4 space-y-2">
                      <p className="font-bold text-sm">{job.company}</p>
                      <p className="text-xs text-primary font-medium">{job.title} · {job.department || 'General'}</p>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">Track:</span> {job.type} · {job.location}
                      </p>
                      {job.requirements && (
                        <p className="text-xs text-muted-foreground line-clamp-3">
                          <span className="font-semibold text-foreground">Focus:</span> {job.requirements}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground col-span-full py-4 text-center">
                    No active recruiting postings yet. Company preparation cards appear automatically once opportunities are posted.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Company Profile & Job Apply Modal */}
        <Dialog open={!!selectedJob} onOpenChange={(o) => !o && setSelectedJob(null)}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>{selectedJob?.title}</DialogTitle>
              <DialogDescription>
                {selectedJob?.company} · {selectedJob?.location} · {selectedJob?.type}
              </DialogDescription>
            </DialogHeader>
            {selectedJob && (
              <div className="space-y-4">
                <div className="relative h-36 rounded-lg overflow-hidden border bg-muted">
                  <Image
                    src={selectedJob.companyLogo || DEFAULT_CAMPUS_IMAGES[3].url}
                    alt={selectedJob.company}
                    fill
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="text-sm space-y-2">
                  <p className="font-semibold">Company Overview</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {selectedJob.companyDescription || `${selectedJob.company} is an official campus recruiting partner hiring from ${selectedJob.department || 'multiple engineering & business'} cohorts.`}
                  </p>
                  {selectedJob.requirements && (
                    <>
                      <p className="font-semibold pt-2">Qualifications &amp; Requirements</p>
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap">{selectedJob.requirements}</p>
                    </>
                  )}
                  <div className="pt-2 text-xs font-medium tabular-nums">
                    Compensation: {selectedJob.salaryMin ? `$${selectedJob.salaryMin.toLocaleString()}–$${(selectedJob.salaryMax || selectedJob.salaryMin).toLocaleString()}` : 'Competitive'} · Deadline: {selectedJob.deadline || 'Rolling'}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button variant="outline" onClick={() => setSelectedJob(null)}>Close</Button>
                  <Button onClick={() => handleApply(selectedJob)}>
                    <CheckCircle2 className="h-4 w-4 mr-1.5" /> Submit Application with Profile Resume
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}