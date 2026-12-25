'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, ArrowLeft, Plus, Trash2, Video, ImageIcon, FileText } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { AppHeader } from '@/components/layout/header';
import { useEffect, useState } from 'react';
import { ClientOnly } from '@/components/ClientOnly';
import { useFirestore, useUser } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { DEFAULT_CAMPUS_IMAGES } from '@/lib/constants/campus';
import { type CustomRegistrationField } from '@/types/campus';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

const eventCategories = ['Academic', 'Cultural', 'Sports', 'Social', 'Workshop', 'Other'] as const;
const eventStatuses = ['Draft', 'Published', 'Archived'] as const;

const eventFormSchema = z
  .object({
    title: z.string().min(3, { message: 'Title must be at least 3 characters long.' }),
    society: z.string().min(2, { message: 'Society/Club name is required.' }),
    date: z.date({ required_error: 'A date is required.' }),
    location: z.string().optional(),
    venue: z.string().optional(),
    isVirtual: z.boolean().default(false),
    isWebinar: z.boolean().default(false),
    virtualLink: z.string().url({ message: 'Please enter a valid URL.' }).optional().or(z.literal('')),
    streamEmbedUrl: z.string().url({ message: 'Please enter a valid embed URL.' }).optional().or(z.literal('')),
    price: z.number().min(0, { message: 'Price must be 0 or more.' }),
    capacity: z.number().min(0).optional(),
    waitlistEnabled: z.boolean().default(true),
    imageUrl: z.string().min(1),
    description: z.string().min(10, { message: 'Description must be at least 10 characters long.' }),
    category: z.enum(eventCategories),
    tags: z.string().optional(),
    status: z.enum(eventStatuses),
  })
  .refine(
    (data) => {
      if (!data.isVirtual && !data.location) return false;
      return true;
    },
    {
      message: 'Location / Venue is required for in-person events.',
      path: ['location'],
    }
  );

type EventFormValues = z.infer<typeof eventFormSchema>;

export default function CreateEventPage() {
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { universityId } = useActiveCampus();
  const [societyName, setSocietyName] = useState('');

  // Custom registration fields
  const [customFields, setCustomFields] = useState<CustomRegistrationField[]>([
    { id: 'cf-diet', label: 'Department / Year', type: 'text', required: false },
  ]);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'select' | 'checkbox'>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [newFieldRequired, setNewFieldRequired] = useState(false);

  // Gallery & promo materials
  const [galleryInput, setGalleryInput] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [promoLabel, setPromoLabel] = useState('');
  const [promoUrl, setPromoUrl] = useState('');
  const [promoMaterials, setPromoMaterials] = useState<{ label: string; url: string }[]>([]);

  // Reminders
  const [emailConfirm, setEmailConfirm] = useState(true);
  const [send24h, setSend24h] = useState(true);
  const [send1h, setSend1h] = useState(true);

  useEffect(() => {
    const storedSociety = localStorage.getItem('userSociety');
    if (storedSociety) setSocietyName(storedSociety);
  }, []);

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: '',
      society: societyName || '',
      date: new Date(new Date().setHours(new Date().getHours() + 24, 0, 0, 0)),
      location: '',
      venue: '',
      isVirtual: false,
      isWebinar: false,
      virtualLink: '',
      streamEmbedUrl: '',
      price: 0,
      capacity: 100,
      waitlistEnabled: true,
      imageUrl: DEFAULT_CAMPUS_IMAGES[0].url,
      description: '',
      category: 'Workshop',
      tags: '',
      status: 'Published',
    },
  });

  useEffect(() => {
    if (societyName) form.setValue('society', societyName);
  }, [societyName, form]);

  const addCustomField = () => {
    if (!newFieldLabel.trim()) return;
    const nextField: CustomRegistrationField = {
      id: `cf-${Date.now()}`,
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: newFieldRequired,
      ...(newFieldType === 'select'
        ? { options: newFieldOptions.split(',').map((s) => s.trim()).filter(Boolean) }
        : {}),
    };
    setCustomFields([...customFields, nextField]);
    setNewFieldLabel('');
    setNewFieldOptions('');
    setNewFieldRequired(false);
  };

  async function onSubmit(values: EventFormValues) {
    if (!user) {
      toast({ title: 'Auth Error', description: 'You must be logged in to create an event.', variant: 'destructive' });
      return;
    }

    const eventsRef = collection(firestore, `universities/${universityId}/events`);

    const eventData = {
      ...values,
      venue: values.venue || values.location || 'Online',
      universityId,
      tags: values.tags ? values.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      imageHint: 'campus event banner',
      galleryUrls,
      promoMaterialUrls: promoMaterials,
      customFields,
      remindersConfig: {
        emailConfirm,
        send24h,
        send1h,
      },
      creatorId: user.uid,
      createdAt: serverTimestamp(),
    };

    try {
      const docRef = await addDoc(eventsRef, eventData);
      toast({ title: 'Event Created', description: `${values.title} (${values.status}) saved.` });
      router.push(`/events/${docRef.id}`);
    } catch (err: any) {
      console.error('Failed to create event:', err);
      toast({ title: 'Error Creating Event', description: err.message || 'Could not create event.', variant: 'destructive' });
      if (err?.code === 'permission-denied') {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({ path: eventsRef.path, operation: 'create', requestResourceData: eventData })
        );
      }
    }
  }

  if (!isUserLoading && !user) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Sign In Required</CardTitle>
            <CardDescription>Please sign in with an organizer, faculty, or admin account to create events.</CardDescription>
            <Button className="mt-6 w-full" asChild><Link href="/login">Go to Log In</Link></Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-6 p-4 lg:p-8 max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
            <Link href="/events"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-2xl font-headline font-bold">Create Campus Event</h1>
            <p className="text-sm text-muted-foreground">Configure ticketing, custom forms, virtual streams, and reminders.</p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base">Core Details & Lifecycle</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Title</FormLabel>
                        <FormControl><Input placeholder="e.g. Annual Tech Summit 2026" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="society"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Organizing Society / Department</FormLabel>
                        <FormControl><Input placeholder="e.g. ACM Tech Club" {...field} disabled={!!societyName} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            {eventCategories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lifecycle State</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            {eventStatuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Date & Time</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button variant="outline" className={cn('pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}>
                                <ClientOnly>
                                  {field.value ? format(field.value, 'PPP p') : <span>Pick a date</span>}
                                </ClientOnly>
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={field.value} onSelect={(d) => d && field.onChange(d)} initialFocus />
                            <div className="p-2 border-t">
                              <Input
                                type="time"
                                defaultValue={field.value ? format(field.value, 'HH:mm') : '10:00'}
                                onChange={(e) => {
                                  const [hours, minutes] = e.target.value.split(':').map(Number);
                                  const next = new Date(field.value || new Date());
                                  next.setHours(hours, minutes);
                                  field.onChange(next);
                                }}
                              />
                            </div>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description & Agenda</FormLabel>
                      <FormControl><Textarea rows={4} placeholder="Speakers, schedule, prerequisites..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Venue & Virtual Event Support */}
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Video className="h-4 w-4 text-primary" /> Venue, Virtual Streaming & Capacity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="isVirtual"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3.5">
                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        <div className="space-y-0.5 leading-none">
                          <FormLabel>Virtual / Hybrid Session</FormLabel>
                          <FormDescription className="text-xs">Enable Zoom/Teams links and live stream embed.</FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="isWebinar"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3.5">
                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        <div className="space-y-0.5 leading-none">
                          <FormLabel>Webinar Registration Flow</FormLabel>
                          <FormDescription className="text-xs">Issue private join link only after registration.</FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>

                {form.watch('isVirtual') ? (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="virtualLink"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Zoom / Microsoft Teams Meeting Link</FormLabel>
                          <FormControl><Input placeholder="https://zoom.us/j/..." {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="streamEmbedUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Live Stream Embed URL (YouTube / Vimeo)</FormLabel>
                          <FormControl><Input placeholder="https://www.youtube.com/embed/..." {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Building / Campus Location</FormLabel>
                          <FormControl><Input placeholder="e.g. Engineering Block A" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="venue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Room / Auditorium</FormLabel>
                          <FormControl><Input placeholder="e.g. Main Auditorium, Hall 2" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                <div className="grid sm:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ticket Price ($ USD)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" value={field.value} onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)} className="tabular-nums" />
                        </FormControl>
                        <FormDescription className="text-xs">0 = Free · &gt;0 uses Temporary Demo Ticket Checkout</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="capacity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Seat Capacity</FormLabel>
                        <FormControl>
                          <Input type="number" value={field.value || ''} onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)} className="tabular-nums" />
                        </FormControl>
                        <FormDescription className="text-xs">0 = Unlimited capacity</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="waitlistEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-md border p-3.5 mt-1">
                        <div>
                          <FormLabel className="text-sm">Enable Waitlist</FormLabel>
                          <FormDescription className="text-xs">Queue overflow registrations</FormDescription>
                        </div>
                        <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Media Gallery & Promotional Materials */}
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><ImageIcon className="h-4 w-4 text-primary" /> Cover Banner, Image Gallery & Promotional Materials</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cover Banner Image</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Choose curated campus banner" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {DEFAULT_CAMPUS_IMAGES.map((img) => (
                            <SelectItem key={img.url} value={img.url}>{img.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormControl><Input placeholder="Or paste custom image URL..." value={field.value} onChange={field.onChange} className="mt-2" /></FormControl>
                    </FormItem>
                  )}
                />

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Gallery Image URLs</Label>
                    <div className="flex gap-2">
                      <Input placeholder="/images/campus-event-cultural.jpg" value={galleryInput} onChange={(e) => setGalleryInput(e.target.value)} />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (!galleryInput.trim()) return;
                          setGalleryUrls([...galleryUrls, galleryInput.trim()]);
                          setGalleryInput('');
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {galleryUrls.map((u, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs border rounded px-2.5 py-1.5">
                        <span className="truncate">{u}</span>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setGalleryUrls(galleryUrls.filter((_, i) => i !== idx))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" /> Promotional Materials (Brochures / Posters)</Label>
                    <div className="flex gap-2">
                      <Input placeholder="Label (e.g. Schedule PDF)" value={promoLabel} onChange={(e) => setPromoLabel(e.target.value)} />
                      <Input placeholder="URL" value={promoUrl} onChange={(e) => setPromoUrl(e.target.value)} />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (!promoLabel.trim() || !promoUrl.trim()) return;
                          setPromoMaterials([...promoMaterials, { label: promoLabel.trim(), url: promoUrl.trim() }]);
                          setPromoLabel('');
                          setPromoUrl('');
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {promoMaterials.map((m, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs border rounded px-2.5 py-1.5">
                        <span className="truncate font-medium">{m.label}</span>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setPromoMaterials(promoMaterials.filter((_, i) => i !== idx))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Custom Registration Form Builder & Automated Reminders */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Custom Registration Form</CardTitle>
                  <CardDescription>Add required or optional attendee questions.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 border rounded-md p-3">
                    <Input placeholder="Question Label (e.g. T-Shirt Size)" value={newFieldLabel} onChange={(e) => setNewFieldLabel(e.target.value)} />
                    <div className="flex gap-2">
                      <Select value={newFieldType} onValueChange={(v: 'text' | 'select' | 'checkbox') => setNewFieldType(v)}>
                        <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">Text</SelectItem>
                          <SelectItem value="select">Dropdown</SelectItem>
                          <SelectItem value="checkbox">Checkbox</SelectItem>
                        </SelectContent>
                      </Select>
                      {newFieldType === 'select' && (
                        <Input placeholder="Options: S, M, L, XL" value={newFieldOptions} onChange={(e) => setNewFieldOptions(e.target.value)} />
                      )}
                      <div className="flex items-center gap-1.5 ml-auto">
                        <Checkbox id="cf-req" checked={newFieldRequired} onCheckedChange={(c) => setNewFieldRequired(!!c)} />
                        <Label htmlFor="cf-req" className="text-xs">Required</Label>
                      </div>
                    </div>
                    <Button type="button" variant="outline" size="sm" className="w-full" onClick={addCustomField}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Form Field
                    </Button>
                  </div>

                  <div className="divide-y border rounded-md">
                    {customFields.map((cf) => (
                      <div key={cf.id} className="flex items-center justify-between px-3 py-2 text-xs">
                        <div>
                          <span className="font-medium">{cf.label}</span>
                          <span className="text-muted-foreground ml-2">({cf.type}{cf.required ? ' · required' : ''})</span>
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setCustomFields(customFields.filter((x) => x.id !== cf.id))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Notifications & Reminders</CardTitle>
                  <CardDescription>Automated attendee confirmation and reminder rules.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="rem-confirm">Send confirmation email & QR pass</Label>
                    <Switch id="rem-confirm" checked={emailConfirm} onCheckedChange={setEmailConfirm} />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="rem-24">24-hour reminder notification</Label>
                    <Switch id="rem-24" checked={send24h} onCheckedChange={setSend24h} />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="rem-1">1-hour reminder notification</Label>
                    <Switch id="rem-1" checked={send1h} onCheckedChange={setSend1h} />
                  </div>
                  <FormField
                    control={form.control}
                    name="tags"
                    render={({ field }) => (
                      <FormItem className="pt-2 border-t">
                        <FormLabel>Search Tags</FormLabel>
                        <FormControl><Input placeholder="ai, hackathon, workshop" {...field} /></FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
              <Button type="submit" size="lg">Publish / Save Event</Button>
            </div>
          </form>
        </Form>
      </main>
    </div>
  );
}
