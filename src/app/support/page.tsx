
'use client';
import { AppHeader } from "@/components/layout/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { type Ticket } from "@/types/campus";
import { getDashboardPathForRole } from "@/lib/auth/roles";
import { ClientOnly } from "@/components/ClientOnly";
import { useCollection, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { collection, query, where, addDoc, serverTimestamp } from "firebase/firestore";
import { useActiveCampus } from "@/lib/campus/use-active-campus";

export default function SupportPage() {
    const { toast } = useToast();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const { profile, universityId } = useActiveCampus();

    const ticketsQuery = useMemoFirebase(
        () => user ? query(collection(firestore, `universities/${universityId}/tickets`), where("studentId", "==", user.uid)) : null,
        [user, firestore, universityId]
    );
    const { data: tickets, isLoading } = useCollection<Ticket>(ticketsQuery);
    
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('');
    const [description, setDescription] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            toast({ title: "Not Authenticated", description: "You must be logged in to submit a ticket.", variant: "destructive" });
            return;
        }

        const newTicket = {
            title,
            category,
            description,
            status: 'Open',
            submitted: serverTimestamp(),
            studentId: user.uid,
            studentName: user.displayName || "Anonymous"
        };

        try {
            await addDoc(collection(firestore, `universities/${universityId}/tickets`), newTicket);
            toast({ title: "Ticket Submitted", description: "Your query has been sent. You will be notified of any updates." });
            setTitle('');
            setCategory('');
            setDescription('');
        } catch (error: any) {
            console.error("Error submitting ticket: ", error);
            toast({ title: "Submission Failed", description: error.message, variant: "destructive" });
        }
    }

  if (!isUserLoading && !user) {
    return (
      <div className="flex min-h-screen w-full flex-col">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Campus Support Center</CardTitle>
            <CardDescription>Please sign in with your campus account to submit or track support tickets.</CardDescription>
            <Button className="mt-6 w-full" asChild><Link href="/login">Go to Log In</Link></Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background overflow-auto">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                <Link href={getDashboardPathForRole(profile?.role)}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Dashboard</span>
                </Link>
            </Button>
            <h1 className="text-xl md:text-2xl font-semibold">Support Center</h1>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-1">
                <Card>
                    <CardHeader>
                        <CardTitle>Create a New Ticket</CardTitle>
                        <CardDescription>Have a question or problem? Let us know.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                             <div className="space-y-2">
                                <Label htmlFor="title">Subject</Label>
                                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Course Registration Error" required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Select required onValueChange={setCategory} value={category}>
                                    <SelectTrigger id="category">
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Academic">Academic</SelectItem>
                                        <SelectItem value="Technical">Technical</SelectItem>
                                        <SelectItem value="Library">Library</SelectItem>
                                        <SelectItem value="Placements">Placements</SelectItem>
                                        <SelectItem value="General">General</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Please describe your issue in detail." required />
                            </div>
                            <Button type="submit" className="w-full">
                                <PlusCircle className="mr-2 h-4 w-4"/>
                                Submit Ticket
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
            <div className="md:col-span-2">
                 <Card>
                    <CardHeader>
                        <CardTitle>My Tickets</CardTitle>
                        <CardDescription>Track the status of your submitted queries.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {isLoading && <p>Loading your tickets...</p>}
                        {!isLoading && tickets && tickets.length > 0 ? tickets.map(ticket => (
                            <div key={ticket.id} className="flex flex-wrap items-start justify-between gap-4 p-4 border rounded-lg">
                                <div>
                                    <p className="font-medium">{ticket.title}</p>
                                    <ClientOnly>
                                        <p className="text-sm text-muted-foreground">
                                            Category: {ticket.category} • Submitted {ticket.submitted ? formatDistanceToNow(ticket.submitted.toDate(), { addSuffix: true }) : 'just now'}
                                        </p>
                                    </ClientOnly>
                                    <p className="text-sm mt-2">{ticket.description}</p>
                                </div>
                                <Badge variant={ticket.status === 'Open' ? 'default' : ticket.status === 'In Progress' ? 'secondary' : 'outline'}>
                                    {ticket.status}
                                </Badge>
                            </div>
                        )) : (
                            !isLoading && (
                                <div className="text-center py-10 text-muted-foreground">
                                    <p>You haven&apos;t submitted any tickets yet.</p>
                                </div>
                            )
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
      </main>
    </div>
  );
}
