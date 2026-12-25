'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building,
  Building2,
  Edit,
  ImagePlus,
  Mail,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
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
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { getDashboardPathForRole } from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';
import { DEFAULT_UNIVERSITY_ID } from '@/lib/constants/campus';
import type { University } from '@/types/campus';

type UniversityFormState = {
  name: string;
  shortName: string;
  tagline: string;
  establishmentYear: string;
  domain: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string;
  status: 'Active' | 'Inactive';
};

function toFormState(univ: University): UniversityFormState {
  return {
    name: univ.name || '',
    shortName: univ.shortName || '',
    tagline: univ.tagline || '',
    establishmentYear: univ.establishmentYear || '',
    domain: univ.domain || '',
    address: univ.address || '',
    phone: univ.phone || '',
    email: univ.email || '',
    logoUrl: univ.logoUrl || '',
    status: univ.status || 'Active',
  };
}

export function UniversityDetailsView() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { profile, university, isSuperAdmin, isLoading } = useActiveCampus();

  const backHref = getDashboardPathForRole(profile?.role || 'Admin');

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [formState, setFormState] = useState<UniversityFormState>(() => toFormState(university));
  const [saving, setSaving] = useState(false);

  const openEditDialog = () => {
    setFormState(toFormState(university));
    setIsEditOpen(true);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 600 * 1024) {
      toast({
        title: 'Logo File Too Large',
        description: 'Please upload a PNG/JPG/SVG logo under 600 KB, or paste an image URL.',
        variant: 'destructive',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormState((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = formState.name.trim();
    const trimmedDomain = formState.domain.trim().toLowerCase();

    if (!trimmedName || !trimmedDomain) {
      toast({
        title: 'Required Fields Missing',
        description: 'Institution name and official domain are required.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        shortName: formState.shortName.trim() || trimmedName.slice(0, 28),
        tagline: formState.tagline.trim(),
        establishmentYear: formState.establishmentYear.trim(),
        domain: trimmedDomain,
        address: formState.address.trim(),
        phone: formState.phone.trim(),
        email: formState.email.trim(),
        logoUrl: formState.logoUrl.trim(),
        status: formState.status,
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(firestore, 'universities', DEFAULT_UNIVERSITY_ID), payload, {
        merge: true,
      });

      toast({
        title: 'Institution Details Updated',
        description: `${trimmedName} branding and profile have been saved.`,
      });
      setIsEditOpen(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to save details.';
      console.error('Failed to save institution details:', error);
      toast({ title: 'Save Failed', description: message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading Institution Details...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col gap-6 p-4 lg:gap-6 lg:p-6 bg-background overflow-auto max-w-5xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" asChild>
              <Link href={backHref}>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-xl md:text-2xl font-semibold">
                University Branding &amp; Details
              </h1>
              <p className="text-xs md:text-sm text-muted-foreground">
                Customize your institution name, logo, official domain, and campus contact details across Campora OS.
              </p>
            </div>
          </div>

          <Button onClick={openEditDialog}>
            <Edit className="mr-2 h-4 w-4" />
            Edit Details
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {university.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={university.logoUrl}
                      alt={university.name}
                      className="h-12 w-12 rounded-xl object-cover border shrink-0 bg-muted"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-xl border bg-primary/10 flex items-center justify-center shrink-0">
                      <Building className="h-6 w-6 text-primary" />
                    </div>
                  )}
                  <div>
                    <CardTitle className="text-lg">{university.name}</CardTitle>
                    <CardDescription>
                      {university.tagline || 'Official institutional profile & dashboard branding.'}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant={university.status === 'Inactive' ? 'secondary' : 'default'}>
                  {university.status || 'Active'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="font-medium text-muted-foreground uppercase text-[10px]">
                    Navbar Short Name
                  </p>
                  <p className="font-semibold text-sm">{university.shortName || university.name}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-medium text-muted-foreground uppercase text-[10px]">
                    Establishment Year
                  </p>
                  <p className="text-sm">{university.establishmentYear || '—'}</p>
                </div>
                <div className="space-y-1 col-span-2">
                  <p className="font-medium text-muted-foreground uppercase text-[10px]">
                    Official Email Domain
                  </p>
                  <p className="text-primary font-mono text-sm">{university.domain}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Contact Information
              </CardTitle>
              <CardDescription>Displayed to students, faculty, and recruiters.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <p className="text-sm">{university.address || 'No campus address configured.'}</p>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                <p className="text-sm">{university.phone || 'No phone configured.'}</p>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                <p className="text-sm">{university.email || 'No contact email configured.'}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit {formState.name || 'University Details'}</DialogTitle>
            <DialogDescription>
              Configure your college/university branding, logo, official domain, and contact details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border p-3.5 bg-muted/20">
              {formState.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={formState.logoUrl}
                  alt="Institution logo preview"
                  className="h-14 w-14 rounded-xl object-cover border shrink-0 bg-background"
                />
              ) : (
                <div className="h-14 w-14 rounded-xl border bg-background flex items-center justify-center shrink-0">
                  <Building2 className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Label
                    htmlFor="college-logo-upload"
                    className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-accent"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Upload Logo
                  </Label>
                  <input
                    id="college-logo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoFileChange}
                  />
                  {formState.logoUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground"
                      onClick={() => setFormState((prev) => ({ ...prev, logoUrl: '' }))}
                    >
                      <X className="h-3.5 w-3.5 mr-1" /> Remove
                    </Button>
                  )}
                </div>
                <Input
                  placeholder="Or paste public logo URL (https://...)"
                  value={formState.logoUrl.startsWith('data:') ? '' : formState.logoUrl}
                  onChange={(e) => setFormState((prev) => ({ ...prev, logoUrl: e.target.value }))}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="college-name">University / College Name</Label>
                <Input
                  id="college-name"
                  placeholder="e.g. St. Xavier Institute of Technology"
                  value={formState.name}
                  onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="college-short-name">Navbar Short Name</Label>
                <Input
                  id="college-short-name"
                  placeholder="e.g. St. Xavier Tech"
                  value={formState.shortName}
                  onChange={(e) => setFormState((prev) => ({ ...prev, shortName: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="college-domain">Official Domain</Label>
                <Input
                  id="college-domain"
                  placeholder="e.g. university.edu"
                  value={formState.domain}
                  onChange={(e) => setFormState((prev) => ({ ...prev, domain: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="college-tagline">Tagline / Motto</Label>
                <Input
                  id="college-tagline"
                  placeholder="e.g. Empowering Future Engineers"
                  value={formState.tagline}
                  onChange={(e) => setFormState((prev) => ({ ...prev, tagline: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="college-year">Establishment Year</Label>
                <Input
                  id="college-year"
                  value={formState.establishmentYear}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, establishmentYear: e.target.value }))
                  }
                />
              </div>

              {isSuperAdmin ? (
                <div className="space-y-2">
                  <Label htmlFor="college-status">Campus Status</Label>
                  <Select
                    value={formState.status}
                    onValueChange={(v) =>
                      setFormState((prev) => ({ ...prev, status: v as 'Active' | 'Inactive' }))
                    }
                  >
                    <SelectTrigger id="college-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="college-phone">Contact Phone</Label>
                  <Input
                    id="college-phone"
                    value={formState.phone}
                    onChange={(e) => setFormState((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
              )}

              {isSuperAdmin && (
                <div className="space-y-2">
                  <Label htmlFor="college-phone">Contact Phone</Label>
                  <Input
                    id="college-phone"
                    value={formState.phone}
                    onChange={(e) => setFormState((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
              )}

              <div className={isSuperAdmin ? 'space-y-2' : 'space-y-2 sm:col-span-2'}>
                <Label htmlFor="college-email">Contact Email</Label>
                <Input
                  id="college-email"
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState((prev) => ({ ...prev, email: e.target.value }))}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="college-address">Campus Address</Label>
                <Input
                  id="college-address"
                  value={formState.address}
                  onChange={(e) => setFormState((prev) => ({ ...prev, address: e.target.value }))}
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <DialogClose asChild>
                <Button variant="outline" type="button" disabled={saving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
