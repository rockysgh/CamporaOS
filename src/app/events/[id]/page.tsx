'use client';

import { useParams, notFound } from 'next/navigation';
import { type Event, type Feedback, type Registration } from '@/types/campus';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Calendar as CalendarIcon,
  MapPin,
  Users,
  DollarSign,
  ArrowLeft,
  Link as LinkIcon,
  Ticket,
  CheckCircle,
  Star,
  QrCode,
  Download,
  Bell,
  Clock,
  Video,
  FileText,
  Printer,
  BarChart3,
  AlertCircle,
  CreditCard,
} from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';
import QRCode from 'qrcode';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AppHeader } from '@/components/layout/header';
import { useEffect, useMemo, useState } from 'react';
import { ClientOnly } from '@/components/ClientOnly';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser as useAuthUser } from '@/firebase';
import { collection, doc, query, where, addDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { dispatchAppNotification } from '@/lib/services/notifications';
import { isStaffRole } from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

function toEmbedUrl(url?: string): string | null {
  if (!url) return null;
  if (url.includes('youtube.com/watch?v=')) {
    const id = url.split('v=')[1]?.split('&')[0];
    return id ? `https://www.youtube.com/embed/${id}` : url;
  }
  if (url.includes('youtu.be/')) {
    const id = url.split('youtu.be/')[1]?.split('?')[0];
    return id ? `https://www.youtube.com/embed/${id}` : url;
  }
  return url;
}

function TicketQrDialog({
  registration,
  event,
  userName,
}: {
  registration: Registration;
  event: Event;
  userName: string;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    const payload =
      registration.qrPayload ||
      JSON.stringify({
        ticketCode: registration.ticketCode || registration.id,
        eventId: event.id,
        userId: registration.userId,
        userName,
      });
    QRCode.toDataURL(payload, { width: 280, margin: 2 })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('QR code generation failed:', err));
  }, [registration, event.id, userName]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="w-full h-10">
          <Ticket className="mr-2 h-4 w-4" /> View Digital QR Ticket
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Digital Event Pass</DialogTitle>
          <DialogDescription>{event.title}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center space-y-4 py-4">
          <div className="p-3 bg-white rounded-xl border">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Digital Event Ticket QR Code" className="w-56 h-56" />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center bg-muted">
                <QrCode className="w-16 h-16 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="text-center space-y-1">
            <p className="font-bold text-lg">{registration.userName || userName}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {event.date?.toDate ? format(event.date.toDate(), 'MMM d, yyyy · p') : ''}
            </p>
            <p className="font-mono text-xs font-semibold text-primary pt-1">
              CODE: {registration.ticketCode || registration.id?.slice(0, 10).toUpperCase()}
            </p>
            <p className="text-xs text-muted-foreground uppercase">
              Status: {registration.status} · {registration.paymentStatus === 'paid' ? 'Paid Ticket' : 'Confirmed Entry'}
            </p>
          </div>
          <div className="flex gap-2 w-full pt-2">
            {qrDataUrl && (
              <Button variant="outline" className="flex-1" asChild>
                <a href={qrDataUrl} download={`ticket-${registration.ticketCode || event.id}.png`}>
                  <Download className="h-4 w-4 mr-2" /> Save QR
                </a>
              </Button>
            )}
            <Button variant="outline" className="flex-1" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" /> Print Pass
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function EventDetailsPage() {
  const params = useParams();
  const { toast } = useToast();
  const eventId = params.id as string;
  const firestore = useFirestore();
  const { user: authUser, isUserLoading } = useAuthUser();
  const { profile, universityId, isLoading: isProfileLoading } = useActiveCampus();

  const eventDocRef = useMemoFirebase(
    () => (authUser ? doc(firestore, `universities/${universityId}/events`, eventId) : null),
    [firestore, eventId, universityId, authUser]
  );
  const { data: event, isLoading } = useDoc<Event>(eventDocRef);

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<string | null>(null);
  const [customResponses, setCustomResponses] = useState<Record<string, string | boolean>>({});
  const [submittingReg, setSubmittingReg] = useState(false);

  // Temporary Demo Ticket Checkout
  const [demoCheckout, setDemoCheckout] = useState<{
    sessionId: string;
    amount: number;
    registrationId: string;
    ticketCode: string;
  } | null>(null);
  const [completingPayment, setCompletingPayment] = useState(false);

  // Organizer Check-in & Reminders
  const [qrScanInput, setQrScanInput] = useState('');
  const [sendingReminder, setSendingReminder] = useState(false);

  // Feedback
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  useEffect(() => {
    setUserName(localStorage.getItem('userName') || authUser?.displayName || 'Student');
    setUserEmail(localStorage.getItem('userEmail') || authUser?.email || '');
    setUserRole(localStorage.getItem('userRole'));
  }, [authUser]);

  const effectiveRole = profile?.role || userRole;
  const isOrganizer = isStaffRole(effectiveRole);
  const profileLoaded = !!authUser && !isProfileLoading;

  const allRegistrationsQuery = useMemoFirebase(() => {
    if (!authUser || !profileLoaded) return null;
    const baseRef = collection(firestore, `universities/${universityId}/registrations`);
    if (isOrganizer) {
      return query(baseRef, where('eventId', '==', eventId));
    }
    return query(baseRef, where('userId', '==', authUser.uid));
  }, [firestore, universityId, eventId, authUser, profileLoaded, isOrganizer]);
  const { data: allRegistrations } = useCollection<Registration>(allRegistrationsQuery);

  const eventRegistrations = useMemo(
    () => (allRegistrations || []).filter((r) => r.eventId === eventId),
    [allRegistrations, eventId]
  );

  const feedbackQuery = useMemoFirebase(
    () => (authUser ? query(collection(firestore, `universities/${universityId}/feedback`), where('eventId', '==', eventId)) : null),
    [firestore, universityId, eventId, authUser]
  );
  const { data: feedbacks } = useCollection<Feedback>(feedbackQuery);

  const myRegistration = useMemo(
    () => eventRegistrations.find((r) => r.userId === authUser?.uid && r.status !== 'cancelled'),
    [eventRegistrations, authUser]
  );

  const confirmedCount = useMemo(
    () => eventRegistrations.filter((r) => r.status === 'registered' || r.status === 'attended').length || 0,
    [eventRegistrations]
  );
  const attendedCount = useMemo(
    () => eventRegistrations.filter((r) => r.status === 'attended').length || 0,
    [eventRegistrations]
  );
  const waitlistEntries = useMemo(
    () => eventRegistrations.filter((r) => r.status === 'waitlisted') || [],
    [eventRegistrations]
  );

  if (isUserLoading || (authUser && isLoading)) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading event...</div>;
  }

  if (!authUser) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Sign In Required</CardTitle>
            <CardDescription>Please log in with your campus account to view event details and register.</CardDescription>
            <Button className="mt-6 w-full" asChild><Link href="/login">Go to Log In</Link></Button>
          </Card>
        </main>
      </div>
    );
  }

  if (!event) {
    return notFound();
  }

  if (effectiveRole === 'Student' && event.status !== 'Published') {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 border">
          <CardTitle className="text-xl font-bold mb-2">Event Not Available</CardTitle>
          <CardDescription>This event is currently in draft or archived status.</CardDescription>
          <Button className="mt-6 w-full" asChild><Link href="/events">Back to Events</Link></Button>
        </Card>
      </div>
    );
  }

  const isPastEvent = event.date?.toDate ? event.date.toDate() < new Date() : false;
  const hasCapacityLimit = typeof event.capacity === 'number' && event.capacity > 0;
  const displayConfirmedCount = isOrganizer ? confirmedCount : Math.max(confirmedCount, event.registeredCount || 0);
  const isFull = hasCapacityLimit ? displayConfirmedCount >= event.capacity! : false;
  const canJoinWaitlist = isFull && event.waitlistEnabled !== false;

  const startDemoCheckout = async (registrationId: string, ticketCode: string) => {
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId,
          eventTitle: event.title,
          amount: event.price,
          registrationId,
          customerEmail: userEmail || authUser.email || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not initialize ticket checkout.');
      }
      if (data.url && data.mode === 'live') {
        window.location.href = data.url;
        return;
      }
      setDemoCheckout({
        sessionId: data.sessionId || `demo_cs_${Date.now()}`,
        amount: event.price,
        registrationId,
        ticketCode,
      });
    } catch (error: any) {
      console.error('Demo checkout launch failed:', error);
      toast({
        title: 'Checkout Launch Failed',
        description: error.message || 'Unable to start ticket payment.',
        variant: 'destructive',
      });
    }
  };

  const handleConfirmDemoPayment = async () => {
    if (!demoCheckout || !authUser) return;
    setCompletingPayment(true);
    try {
      const verifyRes = await fetch('/api/stripe/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: demoCheckout.sessionId,
          expectedAmount: demoCheckout.amount,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.paid) {
        throw new Error(verifyData?.error || 'Demo payment verification did not complete.');
      }

      await updateDoc(doc(firestore, `universities/${universityId}/registrations`, demoCheckout.registrationId), {
        paymentStatus: 'paid',
        amountPaid: demoCheckout.amount,
        stripeSessionId: demoCheckout.sessionId,
      });

      await dispatchAppNotification(
        firestore,
        universityId,
        {
          userId: authUser.uid,
          title: `Payment Receipt: ${event.title}`,
          message: `Demo payment of $${demoCheckout.amount.toFixed(2)} confirmed for ticket ${demoCheckout.ticketCode}.`,
          type: 'event',
          link: `/events/${eventId}`,
          channel: 'in-app',
        },
        {
          emailTo: userEmail || authUser.email || undefined,
          emailSubject: `Receipt: ${event.title} ($${demoCheckout.amount.toFixed(2)})`,
          pushTitle: 'Ticket Payment Confirmed',
        }
      );

      toast({
        title: 'Demo Payment Confirmed',
        description: `$${demoCheckout.amount.toFixed(2)} ticket marked as paid. Receipt saved to Demo Email Outbox.`,
      });
      setDemoCheckout(null);
    } catch (error: any) {
      console.error('Demo payment verification failed:', error);
      toast({
        title: 'Payment Failed',
        description: error.message || 'Could not confirm payment.',
        variant: 'destructive',
      });
    } finally {
      setCompletingPayment(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      toast({ title: 'Login Required', description: 'Please sign in to register.', variant: 'destructive' });
      return;
    }

    // Validate custom required fields
    for (const cf of event.customFields || []) {
      if (cf.required && !customResponses[cf.id]) {
        toast({ title: 'Required Field Missing', description: `Please complete "${cf.label}".`, variant: 'destructive' });
        return;
      }
    }

    setSubmittingReg(true);
    try {
      const ticketCode = `CC-${eventId.slice(0, 4).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const regStatus = isFull && canJoinWaitlist ? 'waitlisted' : 'registered';
      const isPaidEvent = event.price > 0 && regStatus !== 'waitlisted';

      const regRef = await addDoc(collection(firestore, `universities/${universityId}/registrations`), {
        userId: authUser.uid,
        userName: userName || 'Student',
        userEmail: userEmail || authUser.email || '',
        eventId,
        eventTitle: event.title,
        status: regStatus,
        ticketCode,
        qrPayload: JSON.stringify({ ticketCode, eventId, userId: authUser.uid, userName }),
        customResponses,
        paymentStatus: isPaidEvent ? 'pending' : 'free',
        amountPaid: 0,
        timestamp: serverTimestamp(),
      });

      if (regStatus === 'registered' && eventDocRef) {
        updateDoc(eventDocRef, { registeredCount: displayConfirmedCount + 1 }).catch((err) => {
          console.error('Failed to increment event registeredCount:', err);
        });
      }

      await dispatchAppNotification(
        firestore,
        universityId,
        {
          userId: authUser.uid,
          title: regStatus === 'waitlisted' ? `Waitlisted: ${event.title}` : `Registered: ${event.title}`,
          message:
            regStatus === 'waitlisted'
              ? 'You are on the waitlist. We will notify you automatically if a spot opens.'
              : `Your digital pass (${ticketCode}) is ready for ${event.title}.`,
          type: 'event',
          link: `/events/${eventId}`,
          channel: 'in-app',
        },
        {
          emailTo: userEmail || authUser.email || undefined,
          emailSubject: `Confirmation: ${event.title}`,
          pushTitle: regStatus === 'waitlisted' ? `Waitlist Joined` : `Event Confirmed`,
        }
      );

      toast({
        title: regStatus === 'waitlisted' ? 'Added to Waitlist' : 'Registration Confirmed',
        description:
          regStatus === 'waitlisted'
            ? 'You will be notified if capacity expands.'
            : isPaidEvent
            ? `Pass ${ticketCode} created. Complete demo payment below.`
            : `Digital ticket ${ticketCode} generated.`,
      });

      if (isPaidEvent) {
        await startDemoCheckout(regRef.id, ticketCode);
      }
    } catch (error: any) {
      console.error('Event registration failed:', error);
      toast({ title: 'Registration Failed', description: error.message, variant: 'destructive' });
    } finally {
      setSubmittingReg(false);
    }
  };

  const handleCheckIn = async (reg: Registration) => {
    if (!reg.id) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/registrations`, reg.id), {
        status: 'attended',
        checkedInAt: serverTimestamp(),
      });
      toast({ title: 'Checked In', description: `${reg.userName} marked as attended.` });
    } catch (error: any) {
      console.error('Check-in failed:', error);
      toast({ title: 'Check-In Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handlePromoteWaitlist = async (reg: Registration) => {
    if (!reg.id) return;
    try {
      await updateDoc(doc(firestore, `universities/${universityId}/registrations`, reg.id), {
        status: 'registered',
      });
      await dispatchAppNotification(
        firestore,
        universityId,
        {
          userId: reg.userId,
          title: `Spot Confirmed: ${event.title}`,
          message: `Great news! You have been promoted from the waitlist to confirmed registration (${reg.ticketCode}).`,
          type: 'event',
          link: `/events/${eventId}`,
          channel: 'in-app',
        },
        { emailTo: reg.userEmail, emailSubject: `Spot Confirmed: ${event.title}` }
      );
      toast({ title: 'Attendee Promoted', description: `${reg.userName} moved from waitlist to confirmed.` });
    } catch (error: any) {
      console.error('Failed to promote waitlisted attendee:', error);
      toast({ title: 'Promotion Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleQrVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = qrScanInput.trim();
    if (!raw) return;

    let code = raw;
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.ticketCode) code = parsed.ticketCode;
      } catch (parseErr) {
        console.error('Failed to parse QR ticket JSON payload:', parseErr);
      }
    }

    const match = eventRegistrations.find(
      (r) =>
        r.ticketCode?.toLowerCase() === code.toLowerCase() ||
        r.id?.toLowerCase() === code.toLowerCase()
    );

    if (!match) {
      toast({ title: 'Invalid Ticket', description: 'No matching registration found for this QR code.', variant: 'destructive' });
      return;
    }

    if (match.status === 'attended') {
      toast({ title: 'Already Checked In', description: `${match.userName} has already checked in.` });
      setQrScanInput('');
      return;
    }

    await handleCheckIn(match);
    setQrScanInput('');
  };

  const handleSendBatchReminders = async (windowLabel: '24-hour' | '1-hour') => {
    const targets = eventRegistrations.filter((r) => r.status === 'registered');
    if (targets.length === 0) {
      toast({ title: 'No Confirmed Attendees', description: 'There are no registered attendees to remind.' });
      return;
    }

    setSendingReminder(true);
    try {
      await Promise.all(
        targets.map(async (r) => {
          await dispatchAppNotification(
            firestore,
            universityId,
            {
              userId: r.userId,
              title: `${windowLabel} Reminder: ${event.title}`,
              message: `Starting ${windowLabel === '24-hour' ? 'tomorrow' : 'in 1 hour'} at ${event.isVirtual ? 'Online Room' : event.venue || event.location}. Bring ticket ${r.ticketCode || ''}.`,
              type: 'event',
              link: `/events/${eventId}`,
              channel: 'in-app',
            },
            { emailTo: r.userEmail, emailSubject: `Reminder (${windowLabel}): ${event.title}` }
          );
          if (r.id) {
            await updateDoc(doc(firestore, `universities/${universityId}/registrations`, r.id), {
              [windowLabel === '24-hour' ? 'reminder24hSent' : 'reminder1hSent']: true,
            });
          }
        })
      );
      toast({ title: `${windowLabel} Reminders Dispatched`, description: `Notified ${targets.length} confirmed attendees.` });
    } catch (error: any) {
      console.error('Batch reminder dispatch failed:', error);
      toast({ title: 'Reminder Dispatch Error', description: error.message, variant: 'destructive' });
    } finally {
      setSendingReminder(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Ticket Code', 'Name', 'Email', 'Status', 'Payment Status', 'Amount Paid'],
      ...eventRegistrations.map((r) => [
        r.ticketCode || '',
        r.userName,
        r.userEmail,
        r.status,
        r.paymentStatus || 'free',
        String(r.amountPaid || 0),
      ]),
    ];
    const csv = rows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event.title.replace(/\s+/g, '-').toLowerCase()}-attendees.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLifecycleChange = async (newStatus: Event['status']) => {
    if (!eventDocRef) return;
    try {
      await updateDoc(eventDocRef, { status: newStatus });
      toast({ title: 'Event Updated', description: `Event status set to ${newStatus}.` });
    } catch (error: any) {
      console.error('Failed to change event status:', error);
      toast({ title: 'Update Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || feedbackComment.trim().length < 5) {
      toast({ title: 'Feedback Required', description: 'Please enter a brief review (5+ characters).', variant: 'destructive' });
      return;
    }
    try {
      await addDoc(collection(firestore, `universities/${universityId}/feedback`), {
        eventId,
        userId: authUser.uid,
        userName: userName || 'Student',
        rating,
        comment: feedbackComment.trim(),
        date: serverTimestamp(),
      });
      setFeedbackComment('');
      toast({ title: 'Feedback Submitted', description: 'Thank you for rating this event.' });
    } catch (error: any) {
      console.error('Failed to submit event feedback:', error);
      toast({ title: 'Submission Error', description: error.message, variant: 'destructive' });
    }
  };

  const averageRating =
    feedbacks && feedbacks.length > 0
      ? (feedbacks.reduce((acc, f) => acc + f.rating, 0) / feedbacks.length).toFixed(1)
      : '—';

  const analyticsChartData = [
    { metric: 'Registered', count: confirmedCount },
    { metric: 'Checked In', count: attendedCount },
    { metric: 'Waitlist', count: waitlistEntries.length },
  ];

  const embedUrl = toEmbedUrl(event.streamEmbedUrl);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" asChild>
              <Link href="/events"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <span className="text-primary">{event.category}</span>
                <span>·</span>
                <span>{event.society}</span>
                <span>·</span>
                <span>{event.status}</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-headline font-bold">{event.title}</h1>
            </div>
          </div>

          {isOrganizer && (
            <div className="flex items-center gap-2 shrink-0">
              {event.status !== 'Published' && (
                <Button size="sm" onClick={() => handleLifecycleChange('Published')}>Publish</Button>
              )}
              {event.status === 'Published' && (
                <Button size="sm" variant="outline" onClick={() => handleLifecycleChange('Archived')}>Archive</Button>
              )}
            </div>
          )}
        </div>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="flex flex-wrap">
            <TabsTrigger value="details">Overview & Registration</TabsTrigger>
            {isOrganizer && <TabsTrigger value="attendees" className="tabular-nums">Check-in & Roster ({eventRegistrations.length})</TabsTrigger>}
            {isOrganizer && <TabsTrigger value="analytics">Analytics & Reminders</TabsTrigger>}
            <TabsTrigger value="feedback" className="tabular-nums">Feedback ({feedbacks?.length || 0})</TabsTrigger>
          </TabsList>

          {/* TAB 1: OVERVIEW, STREAMING, GALLERY & REGISTRATION */}
          <TabsContent value="details" className="mt-6">
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <Card className="overflow-hidden border">
                  <div className="relative w-full h-64 md:h-80 bg-muted">
                    <Image
                      src={event.imageUrl || '/images/campus-event-tech.jpg'}
                      alt={event.title}
                      fill
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <CardContent className="p-6 space-y-6">
                    <div>
                      <h2 className="text-lg font-headline font-bold mb-2">About This Event</h2>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{event.description}</p>
                    </div>

                    {event.tags && event.tags.length > 0 && (
                      <div className="pt-4 border-t text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground mr-2">Topics:</span>
                        {event.tags.join(' · ')}
                      </div>
                    )}

                    {/* Virtual Stream Embed */}
                    {event.isVirtual && embedUrl && (myRegistration?.status === 'registered' || myRegistration?.status === 'attended' || isOrganizer) && (
                      <div className="pt-4 border-t space-y-2">
                        <h3 className="font-semibold text-sm flex items-center gap-2"><Video className="h-4 w-4 text-primary" /> Live Stream Room</h3>
                        <div className="aspect-video w-full rounded-lg overflow-hidden border bg-black">
                          <iframe
                            src={embedUrl}
                            title={`${event.title} Live Stream`}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    )}

                    {/* Gallery & Promo Materials */}
                    {((event.galleryUrls?.length || 0) > 0 || (event.promoMaterialUrls?.length || 0) > 0) && (
                      <div className="pt-4 border-t space-y-4">
                        {event.galleryUrls && event.galleryUrls.length > 0 && (
                          <div>
                            <h3 className="font-semibold text-sm mb-3">Event Gallery</h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                              {event.galleryUrls.map((url, idx) => (
                                <div key={idx} className="relative h-28 rounded-md overflow-hidden border bg-muted">
                                  <Image src={url} alt={`Event gallery ${idx + 1}`} fill className="object-cover" referrerPolicy="no-referrer" />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {event.promoMaterialUrls && event.promoMaterialUrls.length > 0 && (
                          <div>
                            <h3 className="font-semibold text-sm mb-2">Promotional Materials</h3>
                            <div className="flex flex-wrap gap-2">
                              {event.promoMaterialUrls.map((m, idx) => (
                                <Button key={idx} variant="outline" size="sm" asChild>
                                  <a href={m.url} target="_blank" rel="noopener noreferrer">
                                    <FileText className="h-3.5 w-3.5 mr-1.5" /> {m.label}
                                  </a>
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right Sidebar: Logistics + Registration / Ticket */}
              <div className="space-y-6">
                <Card className="border">
                  <CardHeader>
                    <CardTitle className="text-base">Event Logistics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <div className="flex items-start gap-3">
                      <CalendarIcon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <div>
                        <ClientOnly>
                          <p className="font-medium">{event.date?.toDate ? format(event.date.toDate(), 'EEEE, MMMM d, yyyy') : 'TBA'}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">{event.date?.toDate ? format(event.date.toDate(), 'p') : ''}</p>
                        </ClientOnly>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      {event.isVirtual ? <Video className="h-4 w-4 text-primary mt-0.5 shrink-0" /> : <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />}
                      <div>
                        <p className="font-medium">{event.isVirtual ? (event.isWebinar ? 'Live Webinar' : 'Virtual Event') : event.venue || event.location}</p>
                        {event.isVirtual && event.virtualLink && (myRegistration?.status === 'registered' || isOrganizer) && (
                          <a href={event.virtualLink} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-1">
                            Open Zoom / Teams Link <LinkIcon className="h-3 w-3" />
                          </a>
                        )}
                        {event.isVirtual && event.isWebinar && !myRegistration && !isOrganizer && (
                          <p className="text-xs text-muted-foreground">Join link revealed upon registration</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <DollarSign className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <p className="font-medium tabular-nums">
                        {event.price > 0 ? `$${event.price.toFixed(2)} · Demo Checkout` : 'Free Entry'}
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <Users className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium tabular-nums">
                          {displayConfirmedCount} {hasCapacityLimit ? `/ ${event.capacity} Seats Taken` : 'Registered'}
                        </p>
                        {isOrganizer && waitlistEntries.length > 0 && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 tabular-nums">{waitlistEntries.length} on waitlist</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {myRegistration ? (
                  <Card className="border-primary/50 border bg-primary/5">
                    <CardHeader>
                      <CardTitle className="text-base text-primary flex items-center gap-2">
                        {myRegistration.status === 'waitlisted' ? <Clock className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                        {myRegistration.status === 'waitlisted' ? 'On Event Waitlist' : 'Registration Confirmed'}
                      </CardTitle>
                      <CardDescription>
                        {myRegistration.status === 'waitlisted'
                          ? 'We will notify you immediately if a seat opens up.'
                          : `Ticket Code: ${myRegistration.ticketCode || myRegistration.id?.slice(0, 8)}`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {myRegistration.status !== 'waitlisted' && (
                        <TicketQrDialog registration={myRegistration} event={event} userName={userName} />
                      )}
                      {myRegistration.status !== 'waitlisted' && myRegistration.paymentStatus === 'pending' && event.price > 0 && myRegistration.id && (
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => startDemoCheckout(myRegistration.id!, myRegistration.ticketCode || myRegistration.id!.slice(0, 8))}
                        >
                          <CreditCard className="mr-2 h-4 w-4" /> Pay Ticket (${event.price.toFixed(2)} · Demo)
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  !isPastEvent && (
                    <Card className="border">
                      <CardHeader>
                        <CardTitle className="text-base">
                          {isFull ? (canJoinWaitlist ? 'Join Waitlist' : 'Event Sold Out') : 'Register for Event'}
                        </CardTitle>
                        <CardDescription>
                          {isFull
                            ? 'Capacity has been reached. Reserve your spot in the waitlist queue.'
                            : event.price > 0
                            ? `Ticket fee ($${event.price.toFixed(2)}) · Temporary Demo Checkout opens after registration.`
                            : 'Complete the form below to receive your QR pass.'}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <form onSubmit={handleRegister} className="space-y-4">
                          <div className="space-y-1.5">
                            <Label htmlFor="reg-name">Full Name</Label>
                            <Input id="reg-name" value={userName} onChange={(e) => setUserName(e.target.value)} required />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="reg-email">Email Address</Label>
                            <Input id="reg-email" type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} required />
                          </div>

                          {(event.customFields || []).map((cf) => (
                            <div key={cf.id} className="space-y-1.5">
                              <Label>
                                {cf.label} {cf.required && <span className="text-destructive">*</span>}
                              </Label>
                              {cf.type === 'text' && (
                                <Input
                                  required={cf.required}
                                  value={(customResponses[cf.id] as string) || ''}
                                  onChange={(e) => setCustomResponses({ ...customResponses, [cf.id]: e.target.value })}
                                />
                              )}
                              {cf.type === 'select' && (
                                <Select
                                  value={(customResponses[cf.id] as string) || ''}
                                  onValueChange={(v) => setCustomResponses({ ...customResponses, [cf.id]: v })}
                                >
                                  <SelectTrigger><SelectValue placeholder="Select an option" /></SelectTrigger>
                                  <SelectContent>
                                    {(cf.options || []).map((opt) => (
                                      <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                              {cf.type === 'checkbox' && (
                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    checked={!!customResponses[cf.id]}
                                    onCheckedChange={(c) => setCustomResponses({ ...customResponses, [cf.id]: !!c })}
                                  />
                                  <span className="text-xs text-muted-foreground">Yes</span>
                                </div>
                              )}
                            </div>
                          ))}

                          <Button type="submit" className="w-full" disabled={submittingReg || (isFull && !canJoinWaitlist)}>
                            <Ticket className="mr-2 h-4 w-4" />
                            {submittingReg
                              ? 'Processing...'
                              : isFull
                              ? canJoinWaitlist
                                ? 'Join Waitlist'
                                : 'Event Full'
                              : 'Confirm Registration'}
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  )
                )}
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: ORGANIZER CHECK-IN, QR SCANNER & WAITLIST */}
          {isOrganizer && (
            <TabsContent value="attendees" className="mt-6 space-y-6">
              <div className="grid md:grid-cols-3 gap-6">
                <Card className="border">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2"><QrCode className="h-4 w-4 text-primary" /> QR Ticket Check-In</CardTitle>
                    <CardDescription>Scan or enter a student&apos;s ticket code (e.g. CC-XXXX-XXXXX).</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleQrVerify} className="space-y-3">
                      <Input
                        placeholder="Paste QR payload or Ticket Code..."
                        value={qrScanInput}
                        onChange={(e) => setQrScanInput(e.target.value)}
                        className="font-mono text-xs"
                      />
                      <Button type="submit" className="w-full">Verify & Mark Attended</Button>
                    </form>
                  </CardContent>
                </Card>

                <Card className="md:col-span-2 border">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Attendee & Waitlist Roster</CardTitle>
                      <CardDescription className="tabular-nums">
                        {confirmedCount} confirmed · {attendedCount} checked in · {waitlistEntries.length} waitlisted
                      </CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleExportCsv}>
                      <Download className="h-4 w-4 mr-1.5" /> Export CSV
                    </Button>
                  </CardHeader>
                  <CardContent className="divide-y">
                    {eventRegistrations.length > 0 ? (
                      eventRegistrations.map((reg) => (
                        <div key={reg.id} className="flex flex-wrap items-center justify-between py-3 gap-3 text-sm">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>{(reg.userName || 'S').charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{reg.userName}</p>
                              <p className="text-xs text-muted-foreground font-mono">
                                {reg.userEmail} · {reg.ticketCode || reg.id?.slice(0, 8)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium capitalize text-muted-foreground">{reg.status}</span>
                            {reg.status === 'waitlisted' && (
                              <Button size="sm" variant="outline" onClick={() => handlePromoteWaitlist(reg)}>
                                Promote to Confirmed
                              </Button>
                            )}
                            {reg.status === 'registered' && (
                              <Button size="sm" variant="outline" onClick={() => handleCheckIn(reg)}>
                                Check In
                              </Button>
                            )}
                            {reg.status === 'attended' && (
                              <span className="text-xs font-semibold text-green-600 dark:text-green-400 flex items-center gap-1">
                                <CheckCircle className="h-3.5 w-3.5" /> Attended
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center py-8 text-xs text-muted-foreground">No registrations recorded yet.</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}

          {/* TAB 3: ORGANIZER ANALYTICS & REMINDERS */}
          {isOrganizer && (
            <TabsContent value="analytics" className="mt-6 space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="border">
                  <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Confirmed Spots</CardTitle></CardHeader>
                  <CardContent><div className="text-2xl font-bold tabular-nums">{confirmedCount}</div></CardContent>
                </Card>
                <Card className="border">
                  <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Attendance Rate</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold tabular-nums">
                      {confirmedCount > 0 ? Math.round((attendedCount / confirmedCount) * 100) : 0}%
                    </div>
                  </CardContent>
                </Card>
                <Card className="border">
                  <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Ticket Revenue</CardTitle></CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold tabular-nums">
                      ${eventRegistrations.reduce((acc, r) => acc + (r.amountPaid || 0), 0).toFixed(2)}
                    </div>
                  </CardContent>
                </Card>
                <Card className="border">
                  <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Avg. Rating</CardTitle></CardHeader>
                  <CardContent><div className="text-2xl font-bold tabular-nums">{averageRating} / 5</div></CardContent>
                </Card>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                <Card className="md:col-span-2 border">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> Participation Funnel</CardTitle>
                  </CardHeader>
                  <CardContent className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticsChartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="metric" fontSize={12} />
                        <YAxis allowDecimals={false} fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="border">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2"><Bell className="h-4 w-4 text-primary" /> Event Reminders</CardTitle>
                    <CardDescription>Trigger 24h or 1h notifications to confirmed attendees.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button variant="outline" className="w-full justify-start" disabled={sendingReminder} onClick={() => handleSendBatchReminders('24-hour')}>
                      <Clock className="h-4 w-4 mr-2" /> Send 24-Hour Reminder
                    </Button>
                    <Button variant="outline" className="w-full justify-start" disabled={sendingReminder} onClick={() => handleSendBatchReminders('1-hour')}>
                      <AlertCircle className="h-4 w-4 mr-2" /> Send 1-Hour Reminder
                    </Button>
                    <p className="text-xs text-muted-foreground pt-2">
                      Dispatches in-app notifications, simulated Demo Email Outbox receipts, and push alerts immediately.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}

          {/* TAB 4: FEEDBACK */}
          <TabsContent value="feedback" className="mt-6">
            <div className="grid md:grid-cols-3 gap-6">
              {!isOrganizer && (
                <Card className="border h-fit">
                  <CardHeader>
                    <CardTitle className="text-base">Rate This Event</CardTitle>
                    <CardDescription>Share your experience with the organizers.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button type="button" key={star} onClick={() => setRating(star)}>
                            <Star className={`h-6 w-6 ${star <= rating ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground/30'}`} />
                          </button>
                        ))}
                      </div>
                      <Textarea
                        rows={3}
                        placeholder="What went well? What could improve?"
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                      />
                      <Button type="submit" className="w-full">Submit Review</Button>
                    </form>
                  </CardContent>
                </Card>
              )}

              <Card className={isOrganizer ? 'md:col-span-3 border' : 'md:col-span-2 border'}>
                <CardHeader>
                  <CardTitle className="text-base">Attendee Reviews ({averageRating} / 5.0)</CardTitle>
                </CardHeader>
                <CardContent className="divide-y">
                  {feedbacks && feedbacks.length > 0 ? (
                    feedbacks.map((fb) => (
                      <div key={fb.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold">{fb.userName}</span>
                          <span className="text-amber-500 font-semibold tabular-nums">{fb.rating} / 5</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{fb.comment}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-8 text-xs text-muted-foreground">No reviews submitted yet.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

      </main>

      <Dialog open={!!demoCheckout} onOpenChange={(open) => !open && setDemoCheckout(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" /> Temporary Demo Ticket Checkout
            </DialogTitle>
            <DialogDescription>
              Simulated Stripe checkout while payment keys are paused. Confirming marks your ticket as paid and saves a receipt in your Demo Email Outbox.
            </DialogDescription>
          </DialogHeader>
          {demoCheckout && (
            <div className="space-y-4 py-2 text-sm">
              <div className="rounded-lg border p-4 space-y-2 bg-muted/30">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Event</span>
                  <span className="font-semibold text-right">{event.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Ticket Code</span>
                  <span className="font-mono text-xs">{demoCheckout.ticketCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="font-mono text-xs">VISA •••• 4242 · Demo Mode</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-base font-bold">
                  <span>Total Due</span>
                  <span className="tabular-nums">${demoCheckout.amount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setDemoCheckout(null)}>
              Pay Later
            </Button>
            <Button type="button" disabled={completingPayment} onClick={handleConfirmDemoPayment}>
              {completingPayment ? 'Verifying...' : `Complete Demo Payment ($${demoCheckout?.amount.toFixed(2) || '0.00'})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}