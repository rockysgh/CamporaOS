
'use client';
import { AppHeader } from "@/components/layout/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BookOpen, Users, FileText, PlusCircle } from "lucide-react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useCollection, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { collection, query, where, addDoc, serverTimestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useActiveCampus } from "@/lib/campus/use-active-campus";

export default function MyCoursesPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { universityId } = useActiveCampus();

  const coursesQuery = useMemoFirebase(() => 
    user ? query(collection(firestore, `universities/${universityId}/courses`), where('facultyId', '==', user.uid)) : null,
    [firestore, universityId, user]
  );
  const { data: courses, isLoading } = useCollection(coursesQuery);

  const handleCreateCourse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const form = e.currentTarget;
    const data = {
        code: (form.elements.namedItem('code') as HTMLInputElement).value,
        name: (form.elements.namedItem('name') as HTMLInputElement).value,
        facultyId: user.uid,
        facultyName: user.displayName || "Faculty",
        createdAt: serverTimestamp(),
    };
    try {
        await addDoc(collection(firestore, `universities/${universityId}/courses`), data);
        toast({ title: "Course Created", description: `${data.name} is now in your roster.` });
        form.reset();
    } catch (e: any) {
        console.error('Failed to create course:', e);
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
                <Link href="/dashboard/faculty">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Dashboard</span>
                </Link>
                </Button>
                <h1 className="text-xl md:text-2xl font-semibold">My Courses</h1>
            </div>
            <Dialog>
                <DialogTrigger asChild>
                    <Button><PlusCircle className="mr-2 h-4 w-4"/> New Course</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Course</DialogTitle>
                        <DialogDescription>Initialize a new academic course roster.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateCourse} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="code">Course Code</Label>
                            <Input id="code" name="code" placeholder="e.g. CS301" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="name">Course Name</Label>
                            <Input id="name" name="name" placeholder="e.g. Advanced Algorithms" required />
                        </div>
                        <DialogFooter>
                            <DialogClose asChild><Button type="submit">Create Course</Button></DialogClose>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Manage Your Courses</CardTitle>
                <CardDescription>View course details, manage student rosters, and update gradebooks.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Course ID</TableHead>
                            <TableHead>Course Name</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading && <TableRow><TableCell colSpan={3} className="text-center">Loading courses...</TableCell></TableRow>}
                        {courses?.map(course => (
                            <TableRow key={course.id}>
                                <TableCell className="font-medium">{course.code}</TableCell>
                                <TableCell>{course.name}</TableCell>
                                <TableCell className="text-right space-x-2">
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={`/faculty/students?courseId=${course.id}`}><Users className="mr-2 h-4 w-4"/>Roster</Link>
                                    </Button>
                                    <Button variant="outline" size="sm"><FileText className="mr-2 h-4 w-4"/>Gradebook</Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {!isLoading && !courses?.length && <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground">You haven&apos;t added any courses yet.</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}
