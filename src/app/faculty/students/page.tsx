'use client';
import { AppHeader } from "@/components/layout/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MessageSquare, BookOpen, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useSearchParams } from 'next/navigation';
import { useCollection, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { collection, query, where, addDoc } from "firebase/firestore";
import { useState, Suspense } from "react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useActiveCampus } from "@/lib/campus/use-active-campus";

function StudentsContent() {
  const searchParams = useSearchParams();
  const courseId = searchParams.get('courseId');
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { universityId } = useActiveCampus();

  // Standardizing enrollments path to avoid root collectionGroup triggers
  const enrollmentsQuery = useMemoFirebase(() => {
    if (!user) return null;
    const enrollmentsRef = collection(firestore, `universities/${universityId}/enrollments`);
    
    if (courseId) {
        return query(enrollmentsRef, where("courseId", "==", courseId));
    }
    return query(enrollmentsRef); 
  }, [firestore, universityId, courseId, user]);

  const { data: enrollments, isLoading } = useCollection(enrollmentsQuery);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEnrollments = enrollments?.filter(e => 
    e.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    e.studentEmail.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEnrollStudent = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!courseId) return;
      const form = e.currentTarget;
      const data = {
          studentName: (form.elements.namedItem('name') as HTMLInputElement).value,
          studentEmail: (form.elements.namedItem('email') as HTMLInputElement).value,
          studentId: Math.random().toString(36).substring(7), 
          courseId: courseId,
          attendance: 0,
          grade: 'N/A',
          universityId
      };
      try {
          await addDoc(collection(firestore, `universities/${universityId}/enrollments`), data);
          toast({ title: "Student Enrolled", description: `${data.studentName} added to roster.` });
          form.reset();
      } catch (e: any) {
          console.error('Failed to enroll student:', e);
          toast({ title: "Error", description: e.message, variant: "destructive" });
      }
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background overflow-auto">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                <Link href="/faculty/courses">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Courses</span>
                </Link>
                </Button>
                <h1 className="text-xl md:text-2xl font-semibold">
                    {courseId ? `Students in Course` : "My Students"}
                </h1>
            </div>
            {courseId && (
                <Dialog>
                    <DialogTrigger asChild>
                        <Button><UserPlus className="mr-2 h-4 w-4"/> Enroll Student</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Enroll New Student</DialogTitle>
                            <DialogDescription>Add a student to this course roster.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleEnrollStudent} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="student-name">Full Name</Label>
                                <Input id="student-name" name="name" required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="student-email">Email Address</Label>
                                <Input id="student-email" name="email" type="email" required />
                            </div>
                            <DialogFooter>
                                <DialogClose asChild><Button type="submit">Enroll</Button></DialogClose>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </div>
        
        <Card>
            <CardHeader>
                <CardTitle>Student Roster</CardTitle>
                <CardDescription>View and manage students enrolled in your academic modules.</CardDescription>
                 <div className="flex items-center space-x-2 pt-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="Search students..." 
                            className="pl-9" 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Attendance</TableHead>
                            <TableHead>Current Grade</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading && <TableRow><TableCell colSpan={5} className="text-center">Loading students...</TableCell></TableRow>}
                        {filteredEnrollments?.map(enrollment => (
                            <TableRow key={enrollment.id}>
                                <TableCell className="font-medium flex items-center gap-3">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={`https://picsum.photos/seed/${enrollment.studentId}/40/40`} />
                                        <AvatarFallback>{enrollment.studentName.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    {enrollment.studentName}
                                </TableCell>
                                <TableCell>{enrollment.studentEmail}</TableCell>
                                <TableCell>{enrollment.attendance}%</TableCell>
                                <TableCell><Badge variant="secondary">{enrollment.grade}</Badge></TableCell>
                                <TableCell className="text-right space-x-2">
                                    <Button variant="outline" size="sm"><MessageSquare className="mr-2 h-4 w-4"/>Message</Button>
                                    <Button variant="outline" size="sm"><BookOpen className="mr-2 h-4 w-4"/>Profile</Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {!isLoading && !filteredEnrollments?.length && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No students found.</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function MyStudentsPage() {
    return (
        <Suspense fallback={<div>Loading Roster...</div>}>
            <StudentsContent />
        </Suspense>
    )
}