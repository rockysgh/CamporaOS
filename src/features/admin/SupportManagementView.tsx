'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { ArrowLeft, Edit, Eye, Trash2 } from 'lucide-react';
import { collection, deleteDoc, doc, orderBy, query, updateDoc } from 'firebase/firestore';
import { ClientOnly } from '@/components/ClientOnly';
import { AppHeader } from '@/components/layout/header';
import { Badge } from '@/components/ui/badge';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { getDashboardPathForRole } from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';
import type { Ticket } from '@/types/campus';

const TICKET_STATUSES: Ticket['status'][] = ['Open', 'In Progress', 'Closed'];

function SupportManagementContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile, universityId } = useActiveCampus();

  const backHref = getDashboardPathForRole(profile?.role || 'Admin');

  const ticketsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `universities/${universityId}/tickets`),
      orderBy('submitted', 'desc')
    );
  }, [firestore, user, universityId]);

  const { data: tickets, isLoading } = useCollection<Ticket>(ticketsQuery);

  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [editStatus, setEditStatus] = useState<Ticket['status']>('Open');
  const [viewingTicket, setViewingTicket] = useState<Ticket | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<Ticket | null>(null);

  useEffect(() => {
    const ticketId = searchParams.get('ticketId');
    if (ticketId && tickets) {
      const ticket = tickets.find((t) => t.id === ticketId);
      if (ticket) setViewingTicket(ticket);
    }
  }, [searchParams, tickets]);

  const handleUpdateTicket = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingTicket || !editingTicket.id) return;

    const form = e.currentTarget;
    const updatedData = {
      title: (form.elements.namedItem('title') as HTMLInputElement).value,
      description: (form.elements.namedItem('description') as HTMLTextAreaElement).value,
      status: editStatus,
    };

    try {
      await updateDoc(
        doc(firestore, `universities/${universityId}/tickets`, editingTicket.id),
        updatedData
      );
      toast({
        title: 'Ticket Updated',
        description: `Ticket #${editingTicket.id.substring(0, 5)} has been updated.`,
      });
      setEditingTicket(null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to update ticket.';
      console.error('Failed to update ticket:', error);
      toast({ title: 'Error Updating Ticket', description: message, variant: 'destructive' });
    }
  };

  const handleDeleteTicket = async () => {
    if (!ticketToDelete || !ticketToDelete.id) return;
    try {
      await deleteDoc(
        doc(firestore, `universities/${universityId}/tickets`, ticketToDelete.id)
      );
      toast({
        title: 'Ticket Deleted',
        description: `Ticket #${ticketToDelete.id.substring(0, 5)} has been removed.`,
        variant: 'destructive',
      });
      setTicketToDelete(null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to delete ticket.';
      console.error('Failed to delete ticket:', error);
      toast({ title: 'Error Deleting Ticket', description: message, variant: 'destructive' });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background overflow-auto">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to Dashboard</span>
            </Link>
          </Button>
          <h1 className="text-xl md:text-2xl font-semibold">Support Ticket Management</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Manage Support Tickets</CardTitle>
            <CardDescription>View, edit, or resolve student queries.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center">
                      Loading tickets...
                    </TableCell>
                  </TableRow>
                )}
                {tickets?.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="font-medium">#{ticket.id?.substring(0, 5)}</TableCell>
                    <TableCell>{ticket.title}</TableCell>
                    <TableCell>{ticket.studentName}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{ticket.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <ClientOnly>
                        {ticket.submitted ? format(ticket.submitted.toDate(), 'PPP') : '...'}
                      </ClientOnly>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          ticket.status === 'Open'
                            ? 'default'
                            : ticket.status === 'In Progress'
                            ? 'secondary'
                            : 'outline'
                        }
                      >
                        {ticket.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Dialog
                        open={!!viewingTicket && viewingTicket.id === ticket.id}
                        onOpenChange={(isOpen) => !isOpen && setViewingTicket(null)}
                      >
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setViewingTicket(ticket)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>
                              Ticket Details: #{viewingTicket?.id?.substring(0, 5)}
                            </DialogTitle>
                            <DialogDescription>{viewingTicket?.title}</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <p>
                              <strong>Student:</strong> {viewingTicket?.studentName}
                            </p>
                            <p>
                              <strong>Category:</strong> {viewingTicket?.category}
                            </p>
                            <p>
                              <strong>Status:</strong> {viewingTicket?.status}
                            </p>
                            <p>
                              <strong>Submitted:</strong>{' '}
                              <ClientOnly>
                                {viewingTicket?.submitted
                                  ? format(viewingTicket.submitted.toDate(), 'PPP p')
                                  : ''}
                              </ClientOnly>
                            </p>
                            <div className="p-3 bg-muted rounded-md">
                              <p className="text-sm">{viewingTicket?.description}</p>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Dialog
                        open={!!editingTicket && editingTicket.id === ticket.id}
                        onOpenChange={(isOpen) => !isOpen && setEditingTicket(null)}
                      >
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingTicket(ticket);
                              setEditStatus(ticket.status);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>
                              Edit Ticket: #{editingTicket?.id?.substring(0, 5)}
                            </DialogTitle>
                          </DialogHeader>
                          <form onSubmit={handleUpdateTicket} className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="edit-title">Subject</Label>
                              <Input
                                id="edit-title"
                                name="title"
                                defaultValue={editingTicket?.title}
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="edit-description">Description</Label>
                              <Textarea
                                id="edit-description"
                                name="description"
                                defaultValue={editingTicket?.description}
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="edit-status">Status</Label>
                              <Select
                                name="status"
                                value={editStatus}
                                onValueChange={(v) => setEditStatus(v as Ticket['status'])}
                                required
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a status" />
                                </SelectTrigger>
                                <SelectContent>
                                  {TICKET_STATUSES.map((status) => (
                                    <SelectItem key={status} value={status}>
                                      {status}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <DialogFooter>
                              <DialogClose asChild>
                                <Button type="button" variant="outline">
                                  Cancel
                                </Button>
                              </DialogClose>
                              <Button type="submit">Save Changes</Button>
                            </DialogFooter>
                          </form>
                        </DialogContent>
                      </Dialog>
                      <Dialog
                        open={!!ticketToDelete && ticketToDelete.id === ticket.id}
                        onOpenChange={(isOpen) => !isOpen && setTicketToDelete(null)}
                      >
                        <DialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setTicketToDelete(ticket)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Are you sure?</DialogTitle>
                            <DialogDescription>
                              This action cannot be undone. This will permanently delete the ticket
                              #{ticketToDelete?.id?.substring(0, 5)}.
                            </DialogDescription>
                          </DialogHeader>
                          <DialogFooter>
                            <DialogClose asChild>
                              <Button variant="outline">Cancel</Button>
                            </DialogClose>
                            <Button variant="destructive" onClick={handleDeleteTicket}>
                              Delete
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {!isLoading && !tickets?.length && (
              <p className="text-center py-4">No support tickets found.</p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export function SupportManagementView() {
  return (
    <Suspense
      fallback={<div className="flex min-h-screen items-center justify-center">Loading support tickets...</div>}
    >
      <SupportManagementContent />
    </Suspense>
  );
}
