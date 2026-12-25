
'use client';
import { AppHeader } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle, 
    DialogTrigger,
    DialogFooter,
    DialogClose,
    DialogDescription
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from "@/components/ui/badge";
import { PlusCircle, Edit, Trash2, Download, Eye, BookCopy, Star, Search, Filter, Loader2, FileText } from "lucide-react";
import { type Resource } from "@/types/campus";
import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import Link from "next/link";
import { ClientOnly } from "@/components/ClientOnly";
import { useCollection, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { useActiveCampus } from "@/lib/campus/use-active-campus";

const resourceTypes: Resource['type'][] = ['Study Material', 'Official Document'];
const studyCategories: Resource['category'][] = ['Notes', 'Past Papers', 'Presentation', 'Lab Manual'];
const docCategories: Resource['category'][] = ['Syllabus', 'Academic Calendar', 'Timetable', 'Forms', 'Fee Structure'];

export default function ResourcesPage() {
    const { toast } = useToast();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const { profile, universityId } = useActiveCampus();

    const resourcesQuery = useMemoFirebase(() => {
        if (!user) return null;
        return query(collection(firestore, `universities/${universityId}/resources`), orderBy("uploadDate", "desc"));
    }, [firestore, universityId, user]);
    const { data: allResources, isLoading } = useCollection<Resource>(resourcesQuery);

    const [isNewResourceDialogOpen, setIsNewResourceDialogOpen] = useState(false);
    const [editingResource, setEditingResource] = useState<Resource | null>(null);
    const [resourceToDelete, setResourceToDelete] = useState<Resource | null>(null);

    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    
    const [newResourceType, setNewResourceType] = useState<Resource['type'] | ''>('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedType, setSelectedType] = useState('all');
    const [selectedCategory, setSelectedCategory] = useState('all');

    const canManage = profile?.role === 'Faculty' || profile?.role === 'Library Head' || profile?.role === 'Admin' || profile?.role === 'SuperAdmin';

    const readFileAsDataUrl = (file: File): Promise<string | null> =>
        new Promise((resolve) => {
            if (file.size > 500 * 1024) {
                resolve(null);
                return;
            }
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
        });

    const handleAddResource = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fileInput = form.elements.namedItem('file') as HTMLInputElement;
        const file = fileInput.files?.[0];

        if (!file) {
            toast({ title: "File Required", description: "Please select a file to upload.", variant: "destructive" });
            return;
        }

        setIsUploading(true);
        setUploadProgress(15); 

        const interval = setInterval(() => {
            setUploadProgress(prev => {
                if (prev >= 85) {
                    clearInterval(interval);
                    return 85;
                }
                return prev + 15;
            });
        }, 200);

        try {
            const embeddedUrl = await readFileAsDataUrl(file);
            const titleVal = (form.elements.namedItem('title') as HTMLInputElement).value;
            const descVal = (form.elements.namedItem('description') as HTMLTextAreaElement).value;
            const fallbackSummaryUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(`${titleVal}\n\n${descVal}\n\n(File: ${file.name})`)}`;

            const newResourceData = {
                title: titleVal,
                type: (document.querySelector('[name="type"]') as HTMLInputElement).value as Resource['type'],
                category: (document.querySelector('[name="category"]') as HTMLInputElement).value as Resource['category'],
                description: descVal,
                subject: (form.elements.namedItem('subject') as HTMLInputElement)?.value || '',
                course: (form.elements.namedItem('course') as HTMLInputElement)?.value || '',
                uploadedBy: profile?.name || user?.displayName || profile?.role || 'Staff',
                uploadDate: serverTimestamp(),
                fileUrl: embeddedUrl || fallbackSummaryUrl,
            };

            await addDoc(collection(firestore, `universities/${universityId}/resources`), newResourceData);
            
            setUploadProgress(100);
            setTimeout(() => {
                toast({
                    title: "Resource Added",
                    description: embeddedUrl
                        ? `${newResourceData.title} uploaded and ready to download.`
                        : `${newResourceData.title} added (text summary fallback generated because file exceeded 500 KB).`,
                });
                setIsNewResourceDialogOpen(false);
                setNewResourceType('');
                setIsUploading(false);
                setUploadProgress(0);
                form.reset();
            }, 300);

        } catch (error: any) {
            console.error('Failed to add resource:', error);
            toast({ title: "Error Adding Resource", description: error.message, variant: 'destructive' });
            setIsUploading(false);
        } finally {
            clearInterval(interval);
        }
    };

    const handleUpdateResource = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!editingResource || !editingResource.id) return;

        const form = e.currentTarget;
        const updatedData = {
            title: (form.elements.namedItem('edit-title') as HTMLInputElement).value,
            description: (form.elements.namedItem('edit-description') as HTMLTextAreaElement).value,
            category: (document.querySelector('[name="edit-category"]') as HTMLInputElement).value as Resource['category'],
        };

        try {
            const resourceDocRef = doc(firestore, `universities/${universityId}/resources`, editingResource.id);
            await updateDoc(resourceDocRef, updatedData);
            toast({ title: "Resource Updated", description: `${updatedData.title} has been updated.` });
            setEditingResource(null);
        } catch (error: any) {
            console.error('Failed to update resource:', error);
            toast({ title: "Error Updating Resource", description: error.message, variant: 'destructive' });
        }
    }
    
    const handleDeleteResource = async () => {
        if (!resourceToDelete || !resourceToDelete.id) return;
        try {
            await deleteDoc(doc(firestore, `universities/${universityId}/resources`, resourceToDelete.id));
            toast({ title: "Resource Deleted", description: `${resourceToDelete.title} has been removed.`, variant: "destructive" });
            setResourceToDelete(null);
        } catch (error: any) {
            console.error('Failed to delete resource:', error);
            toast({ title: "Error Deleting Resource", description: error.message, variant: 'destructive' });
        }
    }

    const filteredResources = useMemo(() => {
        return allResources?.filter(resource => {
            const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) || resource.description.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesType = selectedType === 'all' || resource.type === selectedType;
            const matchesCategory = selectedCategory === 'all' || resource.category === selectedCategory;
            return matchesSearch && matchesType && matchesCategory;
        }) || [];
    }, [allResources, searchTerm, selectedType, selectedCategory]);
    
    const studyMaterials = filteredResources.filter(r => r.type === 'Study Material');
    const officialDocs = filteredResources.filter(r => r.type === 'Official Document');

  if (!isUserLoading && !user) {
    return (
      <div className="flex min-h-screen w-full flex-col">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-8 border">
            <CardTitle className="text-xl font-bold mb-2">Sign In Required</CardTitle>
            <CardDescription>Please sign in with your campus account to access the Resource Center.</CardDescription>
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
        <div className="flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-headline font-bold">Resource Center</h1>
                <p className="text-muted-foreground">Find study materials, official documents, and more.</p>
            </div>
            {canManage && (
            <Dialog open={isNewResourceDialogOpen} onOpenChange={setIsNewResourceDialogOpen}>
                <DialogTrigger asChild>
                    <Button size="lg">
                        <PlusCircle className="mr-2 h-5 w-5" />
                        Add Resource
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add New Resource</DialogTitle>
                        <DialogDescription>Upload files to share with the campus community.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddResource} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Title</Label>
                            <Input id="title" name="title" required disabled={isUploading} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Resource Type</Label>
                                <Select name="type" required onValueChange={(value) => setNewResourceType(value as Resource['type'])} disabled={isUploading}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {resourceTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            {newResourceType && (
                                <div className="space-y-2">
                                    <Label>Category</Label>
                                    <Select name="category" required disabled={isUploading}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {(newResourceType === 'Study Material' ? studyCategories : docCategories).map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                         {newResourceType === 'Study Material' && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="subject">Subject</Label>
                                    <Input id="subject" name="subject" placeholder="e.g. Computer Science" disabled={isUploading} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="course">Course Code</Label>
                                    <Input id="course" name="course" placeholder="e.g. CS-101" disabled={isUploading} />
                                </div>
                            </div>
                         )}

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea id="description" name="description" required disabled={isUploading} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="file">File</Label>
                            <Input id="file" name="file" type="file" required disabled={isUploading} />
                        </div>

                        {isUploading && (
                            <div className="space-y-2 pt-2">
                                <div className="flex justify-between text-xs mb-1">
                                    <span>Uploading to Storage...</span>
                                    <span>{uploadProgress}%</span>
                                </div>
                                <Progress value={uploadProgress} />
                            </div>
                        )}

                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="outline" disabled={isUploading}>Cancel</Button></DialogClose>
                            <Button type="submit" disabled={isUploading}>
                                {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                {isUploading ? "Uploading..." : "Upload Resource"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            )}
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 font-headline"><Filter className="h-5 w-5" /> Filters</CardTitle>
                 <div className="flex flex-col md:flex-row gap-4 pt-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search resources..." className="pl-9" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                    </div>
                    <div className="flex gap-4">
                         <Select value={selectedType} onValueChange={setSelectedType}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="All Types" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                {resourceTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                            </SelectContent>
                        </Select>
                         <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="All Categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                { (selectedType === 'all' || selectedType === 'Study Material') && studyCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                { (selectedType === 'all' || selectedType === 'Official Document') && docCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </CardHeader>
        </Card>
        
        {isLoading && <p className="text-center py-8">Loading resources...</p>}

        <Tabs defaultValue="study-material" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="study-material"><BookCopy className="mr-2 h-4 w-4"/> Study Materials</TabsTrigger>
                <TabsTrigger value="official-docs"><FileText className="mr-2 h-4 w-4"/> Official Documents</TabsTrigger>
            </TabsList>
            <TabsContent value="study-material" className="mt-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {studyMaterials.map(resource => (
                        <Card key={resource.id} className="flex flex-col hover:shadow-md transition-shadow">
                            <CardHeader>
                                <CardTitle className="line-clamp-2">{resource.title}</CardTitle>
                                <CardDescription>
                                    <Badge variant="secondary" className="mr-2">{resource.category}</Badge>
                                    <span className="text-xs">by {resource.uploadedBy}</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-grow">
                                <p className="text-sm text-muted-foreground line-clamp-3">{resource.description}</p>
                            </CardContent>
                            <CardFooter className="flex justify-between items-center border-t pt-4">
                                <div className="flex items-center gap-1 text-yellow-500">
                                    <Star className="h-4 w-4 fill-current" />
                                    <Star className="h-4 w-4 fill-current" />
                                    <Star className="h-4 w-4 fill-current" />
                                    <Star className="h-4 w-4 fill-current" />
                                    <Star className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground ml-1">(4.0)</span>
                                </div>
                                <div className="space-x-1">
                                    <Button asChild variant="outline" size="icon" className="h-8 w-8"><Link href={resource.fileUrl} target="_blank"><Eye className="h-4 w-4"/></Link></Button>
                                    <Button asChild size="icon" className="h-8 w-8"><Link href={resource.fileUrl} download><Download className="h-4 w-4"/></Link></Button>
                                    {canManage && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingResource(resource)}><Edit className="h-4 w-4" /></Button>}
                                </div>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
                 {studyMaterials.length === 0 && !isLoading && <p className="text-center py-10 text-muted-foreground">No study materials match your criteria.</p>}
            </TabsContent>
            <TabsContent value="official-docs" className="mt-4">
                <Card>
                    <CardContent className="p-0">
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Title</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {officialDocs.map(resource => (
                                    <TableRow key={resource.id}>
                                        <TableCell className="font-medium">{resource.title}</TableCell>
                                        <TableCell><Badge variant="outline">{resource.category}</Badge></TableCell>
                                        <TableCell><ClientOnly>{resource.uploadDate ? format(resource.uploadDate.toDate(), "PPP") : ''}</ClientOnly></TableCell>
                                        <TableCell className="text-right space-x-1">
                                            <Button asChild variant="outline" size="icon" className="h-8 w-8"><Link href={resource.fileUrl} target="_blank"><Eye className="h-4 w-4"/></Link></Button>
                                            <Button asChild size="icon" className="h-8 w-8"><Link href={resource.fileUrl} download><Download className="h-4 w-4"/></Link></Button>
                                            {canManage && (
                                                <>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingResource(resource)}><Edit className="h-4 w-4" /></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setResourceToDelete(resource)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                                </>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {officialDocs.length === 0 && !isLoading && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No official documents match your criteria.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
        
        {!isLoading && filteredResources.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
                <p className="text-lg">No Resources Found</p>
                <p>Try adjusting your search or filter settings.</p>
            </div>
        )}

        {canManage && (
            <>
                <Dialog open={!!editingResource} onOpenChange={(isOpen) => !isOpen && setEditingResource(null)}>
                    <DialogContent>
                        <DialogHeader><DialogTitle>Edit Resource</DialogTitle></DialogHeader>
                        <form onSubmit={handleUpdateResource} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-title">Title</Label>
                                <Input id="edit-title" name="edit-title" defaultValue={editingResource?.title} required />
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select name="edit-category" defaultValue={editingResource?.category} required>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {(editingResource?.type === 'Study Material' ? studyCategories : docCategories).map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-description">Description</Label>
                                <Textarea id="edit-description" name="edit-description" defaultValue={editingResource?.description} required />
                            </div>
                            <DialogFooter>
                                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                                <Button type="submit">Save Changes</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
                <Dialog open={!!resourceToDelete} onOpenChange={(isOpen) => !isOpen && setResourceToDelete(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Are you sure?</DialogTitle>
                            <DialogDescription>This will permanently delete the resource: {resourceToDelete?.title}.</DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                            <Button variant="destructive" onClick={handleDeleteResource}>Delete</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </>
        )}
      </main>
    </div>
  );
}
