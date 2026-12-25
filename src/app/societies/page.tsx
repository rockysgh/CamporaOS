'use client';

import { AppHeader } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DEFAULT_CAMPUS_IMAGES } from '@/lib/constants/campus';
import { type Society } from '@/types/campus';
import { Users, PlusCircle, Search, ArrowRight, CheckCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useMemo, useState } from 'react';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

const CLUB_CATEGORIES = ['All', 'Technical', 'Cultural', 'Sports', 'Academic', 'Entrepreneurship', 'Social'];

export default function SocietiesPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { universityId, university } = useActiveCampus();

  const [userRole, setUserRole] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);

  // Create society fields
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState('Technical');
  const [newDesc, setNewDesc] = useState('');
  const [newMission, setNewMission] = useState('');
  const [newLogo, setNewLogo] = useState(DEFAULT_CAMPUS_IMAGES[2].url);

  useEffect(() => {
    setUserRole(localStorage.getItem('userRole'));
  }, []);

  const canCreate = userRole && ['Admin', 'SuperAdmin', 'Society Head'].includes(userRole);

  const societiesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(firestore, `universities/${universityId}/societies`));
  }, [firestore, universityId, user]);
  const { data: societies, isLoading } = useCollection<Society>(societiesQuery);

  const filtered = useMemo(() => {
    if (!societies) return [];
    return societies.filter((s) => {
      const matchesSearch =
        !searchTerm ||
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = categoryFilter === 'All' || (s.category || 'Technical') === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [societies, searchTerm, categoryFilter]);

  const handleCreateSociety = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(firestore, `universities/${universityId}/societies`), {
        name: newName.trim(),
        category: newCat,
        description: newDesc.trim(),
        mission: newMission.trim() || newDesc.trim(),
        history: `Founded as a registered student organization at ${university.name}.`,
        logoUrl: newLogo,
        logoHint: 'society cover banner',
        memberCount: 1,
        members: { [user.uid]: 'owner' },
        leadership: [{ name: user.displayName || 'President', role: 'President', email: user.email || '' }],
        achievements: [],
        galleryUrls: [],
        socialLinks: {},
        membershipQuestions: ['Why would you like to join this club?', 'What skills or interests do you bring?'],
        recruitmentOpen: true,
      });
      toast({ title: 'Organization Created', description: `${newName} is now listed in the directory.` });
      setCreateOpen(false);
      setNewName('');
      setNewDesc('');
      setNewMission('');
    } catch (error: any) {
      console.error('Failed to create society:', error);
      toast({ title: 'Creation Failed', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 space-y-6 p-4 lg:p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-headline font-bold tracking-tight">Societies &amp; Clubs Directory</h1>
            <p className="text-sm text-muted-foreground mt-1">Discover student organizations, leadership opportunities, and open roles.</p>
          </div>
          {canCreate && (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button className="shrink-0">
                  <PlusCircle className="mr-2 h-4 w-4" /> Register Organization
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Register Society or Club</DialogTitle>
                  <DialogDescription>Create an official organization profile page.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateSociety} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="soc-name">Organization Name</Label>
                    <Input id="soc-name" required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Robotics & Autonomous Systems Club" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Select value={newCat} onValueChange={setNewCat}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {CLUB_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Cover Image</Label>
                      <Select value={newLogo} onValueChange={setNewLogo}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {DEFAULT_CAMPUS_IMAGES.map((img) => (
                            <SelectItem key={img.url} value={img.url}>{img.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="soc-desc">Description</Label>
                    <Textarea id="soc-desc" rows={3} required value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="soc-mission">Mission Statement</Label>
                    <Textarea id="soc-mission" rows={2} value={newMission} onChange={(e) => setNewMission(e.target.value)} />
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                    <Button type="submit">Create Society</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search societies and clubs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CLUB_CATEGORIES.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={categoryFilter === cat ? 'default' : 'outline'}
                onClick={() => setCategoryFilter(cat)}
                className="h-8 text-xs"
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {isLoading && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-72 border rounded-lg bg-muted/40 animate-pulse" />)}
          </div>
        )}

        {!isLoading && filtered.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((society) => {
              const isMember = user ? !!society.members?.[user.uid] : false;
              return (
                <Card key={society.id} className="overflow-hidden border hover:border-primary/40 transition-colors flex flex-col">
                  <Link href={`/societies/${society.id}`}>
                    <div className="relative h-40 bg-muted">
                      <Image
                        src={society.logoUrl || '/images/society-robotics.jpg'}
                        alt={society.name}
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </Link>
                  <CardContent className="p-4 flex flex-col flex-1">
                    <div className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1.5">
                      <span className="text-primary">{society.category || 'Student Club'}</span>
                      {society.recruitmentOpen && (
                        <>
                          <span>·</span>
                          <span className="text-green-600 dark:text-green-400">Recruiting</span>
                        </>
                      )}
                    </div>
                    <CardTitle className="text-lg font-headline font-bold mb-1.5 line-clamp-1">
                      <Link href={`/societies/${society.id}`} className="hover:text-primary">{society.name}</Link>
                    </CardTitle>
                    <CardDescription className="text-xs line-clamp-3 flex-1 mb-4">{society.description}</CardDescription>

                    <div className="flex items-center justify-between pt-3 border-t text-xs">
                      <span className="text-muted-foreground flex items-center gap-1.5 tabular-nums">
                        <Users className="h-3.5 w-3.5" /> {society.memberCount} Members
                      </span>
                      <Button size="sm" variant={isMember ? 'secondary' : 'outline'} asChild>
                        <Link href={`/societies/${society.id}`}>
                          {isMember ? <><CheckCircle className="h-3.5 w-3.5 mr-1" /> Profile</> : <>Explore <ArrowRight className="h-3.5 w-3.5 ml-1" /></>}
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-16 border border-dashed rounded-lg text-sm text-muted-foreground">
            No societies match your current filter.
          </div>
        )}
      </main>
    </div>
  );
}
