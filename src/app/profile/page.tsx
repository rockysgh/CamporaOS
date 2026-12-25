'use client';

import { AppHeader } from '@/components/layout/header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Check,
  ExternalLink,
  FileText,
  FolderGit2,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Save,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  updateEmail,
  updatePassword,
} from 'firebase/auth';
import {
  type Certification,
  type PortfolioProject,
  type ResumeData,
  type SkillEndorsement,
  type User as UserProfile,
} from '@/types/campus';
import { dispatchAppNotification, requestBrowserPushPermission } from '@/lib/services/notifications';
import { getDashboardPathForRole } from '@/lib/auth/roles';
import { useActiveCampus } from '@/lib/campus/use-active-campus';

const AVAILABLE_TOPICS = ['Academic', 'Placements', 'Technology', 'Cultural', 'Sports', 'Administrative'];

export default function ProfilePage() {
  const { toast } = useToast();
  const { user, profile, universityId, university } = useActiveCampus();
  const firestore = useFirestore();
  const auth = useAuth();

  const [activeTab, setActiveTab] = useState('personal');
  const [isSaving, setIsSaving] = useState(false);

  // Email & Password Login Setup
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordLinkedOverride, setPasswordLinkedOverride] = useState(false);

  // Personal & Contact
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');

  // Academic & Extracurriculars
  const [department, setDepartment] = useState('Computer Science');
  const [yearOfStudy, setYearOfStudy] = useState('3');
  const [studentId, setStudentId] = useState('');
  const [batch, setBatch] = useState('2023-2027');
  const [gpa, setGpa] = useState('3.8');
  const [achievements, setAchievements] = useState<string[]>([]);
  const [newAchievement, setNewAchievement] = useState('');
  const [extracurriculars, setExtracurriculars] = useState<string[]>([]);
  const [newExtracurricular, setNewExtracurricular] = useState('');

  // Career, Resume Builder, Portfolio & Skills
  const [skills, setSkills] = useState<string[]>([]);
  const [endorsements, setEndorsements] = useState<SkillEndorsement[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projLink, setProjLink] = useState('');
  const [projTech, setProjTech] = useState('');

  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [certName, setCertName] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDate, setCertDate] = useState('');

  const [resumeData, setResumeData] = useState<ResumeData>({
    template: 'modern',
    summary: '',
    education: {
      degree: 'B.S. in Computer Science',
      institution: 'Campora OS University',
      graduationYear: '2027',
      gpa: '3.8',
    },
    experience: [],
  });

  // Preferences
  const [followedTopics, setFollowedTopics] = useState<string[]>(['Academic', 'Placements']);
  const [notifPrefs, setNotifPrefs] = useState({
    email: true,
    sms: false,
    push: false,
    eventReminders: true,
    deadlineAlerts: true,
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlTab = new URLSearchParams(window.location.search).get('tab');
      if (urlTab && ['personal', 'academic', 'career', 'preferences'].includes(urlTab)) {
        setActiveTab(urlTab);
      }
    }
  }, []);

  useEffect(() => {
    if (profile) {
      const parts = (profile.name || '').split(' ');
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
      setEmail(profile.email || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setAvatarUrl(profile.avatar || '');
      setHeadline(profile.headline || '');
      setBio(profile.bio || '');
      setDepartment(profile.department || 'Computer Science');
      setYearOfStudy(profile.yearOfStudy || '3');
      setStudentId(profile.studentId || '');
      setBatch(profile.batch || '2023-2027');
      setGpa(profile.gpa || '3.8');
      setAchievements(profile.achievements || []);
      setExtracurriculars(profile.extracurriculars || []);
      setSkills(profile.skills || []);
      setEndorsements(profile.endorsements || []);
      setProjects(profile.portfolioProjects || []);
      setCertifications(profile.certifications || []);
      if (profile.resumeData) {
        setResumeData(profile.resumeData);
      } else {
        setResumeData((prev) => ({
          ...prev,
          education: {
            degree: `B.S. in ${profile.department || 'Computer Science'}`,
            institution: university.name || 'Campora OS University',
            graduationYear: '2027',
            gpa: profile.gpa || '3.8',
          },
        }));
      }
      if (profile.followedTopics) setFollowedTopics(profile.followedTopics);
      if (profile.notificationPrefs) setNotifPrefs(profile.notificationPrefs);
    }
  }, [profile, university.name]);

  const handleSaveProfile = async (sectionLabel = 'Profile') => {
    if (!user) {
      toast({ title: 'Not Authenticated', description: 'Please sign in to save changes.', variant: 'destructive' });
      return;
    }
    setIsSaving(true);
    try {
      const fullName = `${firstName} ${lastName}`.trim() || profile?.name || 'Student';
      const userDocRef = doc(firestore, 'users', user.uid);

      const updates: Partial<UserProfile> = {
        name: fullName,
        phone,
        address,
        avatar: avatarUrl,
        headline,
        bio,
        department,
        yearOfStudy,
        studentId,
        batch,
        gpa,
        achievements,
        extracurriculars,
        skills,
        endorsements,
        portfolioProjects: projects,
        certifications,
        resumeData,
        followedTopics,
        notificationPrefs: notifPrefs,
      };

      if (email && user.email && email !== user.email && !user.email.endsWith('@phone.campus.local')) {
        if (auth.currentUser) {
          await updateEmail(auth.currentUser, email);
          await sendEmailVerification(auth.currentUser);
          updates.email = email;
        }
      }

      await updateDoc(userDocRef, updates);

      localStorage.setItem('userName', fullName);
      if (email) localStorage.setItem('userEmail', email);
      if (avatarUrl) localStorage.setItem('userAvatar', avatarUrl);
      window.dispatchEvent(new Event('storage'));

      toast({ title: `${sectionLabel} Updated`, description: 'Your changes have been saved to your profile.' });
    } catch (error: any) {
      console.error('Failed to update user profile:', error);
      toast({ title: 'Save Failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'avatar' | 'resume') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 600 * 1024) {
      toast({
        title: 'File Too Large',
        description: 'Please select a file under 600 KB for direct profile storage.',
        variant: 'destructive',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (target === 'avatar') {
        setAvatarUrl(dataUrl);
      } else {
        setResumeData((prev) => ({
          ...prev,
          resumeFileName: file.name,
          resumeFileUrl: dataUrl,
        }));
      }
      toast({ title: target === 'avatar' ? 'Photo Ready' : 'Resume Attached', description: 'Click Save to persist to your profile.' });
    };
    reader.onerror = () => {
      console.error('File reading failed for profile upload');
    };
    reader.readAsDataURL(file);
  };

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed || skills.includes(trimmed)) return;
    setSkills([...skills, trimmed]);
    setEndorsements([...endorsements, { skill: trimmed, count: 1, endorsedBy: user ? [user.uid] : [] }]);
    setNewSkill('');
  };

  const handleEndorseSkill = (skillName: string) => {
    if (!user) return;
    setEndorsements((prev) =>
      prev.map((item) => {
        if (item.skill !== skillName) return item;
        if (item.endorsedBy.includes(user.uid)) return item;
        return {
          ...item,
          count: item.count + 1,
          endorsedBy: [...item.endorsedBy, user.uid],
        };
      })
    );
  };

  const handleAddProject = () => {
    if (!projTitle.trim() || !projDesc.trim()) return;
    const item: PortfolioProject = {
      id: `proj-${Date.now()}`,
      title: projTitle.trim(),
      description: projDesc.trim(),
      link: projLink.trim() || undefined,
      techStack: projTech.split(',').map((t) => t.trim()).filter(Boolean),
    };
    setProjects([...projects, item]);
    setProjTitle('');
    setProjDesc('');
    setProjLink('');
    setProjTech('');
  };

  const handleAddCert = () => {
    if (!certName.trim() || !certIssuer.trim()) return;
    setCertifications([
      ...certifications,
      { id: `cert-${Date.now()}`, name: certName.trim(), issuer: certIssuer.trim(), date: certDate || '2026' },
    ]);
    setCertName('');
    setCertIssuer('');
    setCertDate('');
  };

  const handleAddExperience = () => {
    setResumeData((prev) => ({
      ...prev,
      experience: [
        ...(prev.experience || []),
        { id: `exp-${Date.now()}`, role: 'Role / Title', organization: 'Organization', period: '2025 – Present', highlights: '' },
      ],
    }));
  };

  const hasPasswordLinked =
    passwordLinkedOverride || !!user?.providerData?.some((p) => p.providerId === 'password');
  const hasGoogleLinked = !!user?.providerData?.some((p) => p.providerId === 'google.com');

  const handleSetOrUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      toast({
        title: 'Email Required',
        description: 'Your account needs an email address to link Email & Password sign-in.',
        variant: 'destructive',
      });
      return;
    }
    if (newPassword.length < 6) {
      toast({
        title: 'Password Too Short',
        description: 'Use at least 6 characters for your password.',
        variant: 'destructive',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: 'Passwords Do Not Match',
        description: 'Confirm password must match your new password.',
        variant: 'destructive',
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const performAction = async () => {
        if (hasPasswordLinked) {
          await updatePassword(currentUser, newPassword);
        } else {
          const credential = EmailAuthProvider.credential(currentUser.email!, newPassword);
          await linkWithCredential(currentUser, credential);
        }
      };

      try {
        await performAction();
      } catch (err: any) {
        if (err?.code === 'auth/requires-recent-login' && hasGoogleLinked) {
          await reauthenticateWithPopup(currentUser, new GoogleAuthProvider());
          await performAction();
        } else {
          throw err;
        }
      }

      setPasswordLinkedOverride(true);
      setNewPassword('');
      setConfirmPassword('');
      toast({
        title: hasPasswordLinked ? 'Password Updated' : 'Email & Password Login Enabled',
        description: `You can now sign in at /login using ${currentUser.email} and this password.`,
      });
    } catch (error: any) {
      const message =
        error?.code === 'auth/operation-not-allowed'
          ? 'Enable Email/Password in Firebase Console (Authentication -> Sign-in method -> Email/Password) first.'
          : error?.code === 'auth/requires-recent-login'
          ? 'Please sign out and sign back in, then try setting your password again.'
          : error?.message || 'Unable to set password.';
      toast({ title: 'Password Setup Failed', description: message, variant: 'destructive' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const getDashboardLink = () => getDashboardPathForRole(profile?.role);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <AppHeader />
      <main className="flex-1 p-4 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="h-8 w-8" asChild>
              <Link href={getDashboardLink()}>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-headline font-bold">Profile, Career & Portfolio</h1>
              <p className="text-sm text-muted-foreground">Manage your university identity, achievements, resume, and feed preferences.</p>
            </div>
          </div>
          <Button onClick={() => handleSaveProfile('Profile')} disabled={isSaving}>
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save All Changes'}
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 max-w-2xl print:hidden">
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="academic">Academic & Activities</TabsTrigger>
            <TabsTrigger value="career">Resume & Portfolio</TabsTrigger>
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
          </TabsList>

          {/* TAB 1: PERSONAL INFO */}
          <TabsContent value="personal" className="mt-6">
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Profile Photo</CardTitle>
                  <CardDescription>Upload an image or paste a URL.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-4">
                  <Avatar className="h-28 w-28 border">
                    {avatarUrl && <AvatarImage src={avatarUrl} alt={firstName} referrerPolicy="no-referrer" />}
                    <AvatarFallback className="text-2xl">{(firstName || 'U').charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="w-full space-y-2">
                    <Label htmlFor="avatar-file" className="w-full">
                      <div className="flex items-center justify-center gap-2 border rounded-md py-2 px-3 text-sm font-medium cursor-pointer hover:bg-muted">
                        <Upload className="h-4 w-4" /> Upload Photo
                      </div>
                      <input id="avatar-file" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'avatar')} />
                    </Label>
                    <Input
                      placeholder="Or paste photo URL..."
                      value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-2 border">
                <CardHeader>
                  <CardTitle className="text-base">Personal & Contact Details</CardTitle>
                  <CardDescription>Visible to verified organizers and placement staff.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="first-name">First Name</Label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="first-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="pl-9" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="last-name">Last Name</Label>
                      <Input id="last-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="pl-9 tabular-nums" placeholder="+1 555-0192" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Institution</Label>
                    <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                      <Building2 className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-medium">{university.name}</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="headline">Professional Headline</Label>
                    <Input id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Junior CS Student · Full-Stack & Robotics Enthusiast" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="address">Campus / Residential Address</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} className="pl-9" placeholder="North Residence Hall, Room 312" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bio">Short Bio</Label>
                    <Textarea id="bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell societies and recruiters about your interests..." />
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-3 border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-primary" />
                    Sign-In Methods &amp; Password
                  </CardTitle>
                  <CardDescription>
                    Enable or update Email &amp; Password sign-in alongside Google / College SSO for {user?.email || 'your account'}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground font-medium">Linked providers:</span>
                    {hasGoogleLinked && (
                      <span className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Google
                      </span>
                    )}
                    {hasPasswordLinked ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-300 px-2.5 py-1 font-medium">
                        <Check className="h-3.5 w-3.5" /> Email &amp; Password Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md border px-2.5 py-1 text-muted-foreground">
                        Email &amp; Password Not Set Yet
                      </span>
                    )}
                  </div>

                  <form onSubmit={handleSetOrUpdatePassword} className="grid sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1.5">
                      <Label htmlFor="new-login-password">
                        {hasPasswordLinked ? 'New Password' : 'Set Login Password'}
                      </Label>
                      <Input
                        id="new-login-password"
                        type="password"
                        minLength={6}
                        required
                        placeholder="Min. 6 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        disabled={isUpdatingPassword}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="confirm-login-password">Confirm Password</Label>
                      <Input
                        id="confirm-login-password"
                        type="password"
                        minLength={6}
                        required
                        placeholder="Repeat password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={isUpdatingPassword}
                      />
                    </div>
                    <Button type="submit" disabled={isUpdatingPassword}>
                      <KeyRound className="mr-2 h-4 w-4" />
                      {isUpdatingPassword
                        ? 'Saving...'
                        : hasPasswordLinked
                        ? 'Update Password'
                        : 'Enable Email & Password'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 2: ACADEMIC & EXTRACURRICULARS */}
          <TabsContent value="academic" className="mt-6 space-y-6">
            <Card className="border">
              <CardHeader>
                <CardTitle className="text-base">Academic Details</CardTitle>
                <CardDescription>Keep your department, student ID, and academic standing current.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select value={department} onValueChange={setDepartment}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Computer Science">Computer Science</SelectItem>
                      <SelectItem value="Electrical">Electrical Engineering</SelectItem>
                      <SelectItem value="Mechanical">Mechanical Engineering</SelectItem>
                      <SelectItem value="Business">Business & Finance</SelectItem>
                      <SelectItem value="Design">Design & Arts</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="student-id">Student / Faculty ID</Label>
                  <Input id="student-id" value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="CS2025001" className="font-mono" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="year">Year of Study</Label>
                  <Input id="year" value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)} className="tabular-nums" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="batch">Batch / Cohort</Label>
                  <Input id="batch" value={batch} onChange={(e) => setBatch(e.target.value)} className="tabular-nums" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gpa">Cumulative GPA</Label>
                  <Input id="gpa" value={gpa} onChange={(e) => setGpa(e.target.value)} className="tabular-nums" />
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Award className="h-4 w-4 text-primary" /> Academic Achievements</CardTitle>
                  <CardDescription>Dean&apos;s list, scholarships, paper publications, and hackathon awards.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. Dean's Honor List Fall 2025"
                      value={newAchievement}
                      onChange={(e) => setNewAchievement(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        if (!newAchievement.trim()) return;
                        setAchievements([...achievements, newAchievement.trim()]);
                        setNewAchievement('');
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="divide-y border rounded-md">
                    {achievements.length > 0 ? (
                      achievements.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between px-3 py-2 text-sm">
                          <span>{item}</span>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAchievements(achievements.filter((_, i) => i !== idx))}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p className="p-4 text-xs text-muted-foreground text-center">No achievements added yet.</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Extracurricular Activities Tracker</CardTitle>
                  <CardDescription>Clubs, athletics, volunteering, and campus leadership.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. Robotics Society — Hardware Lead"
                      value={newExtracurricular}
                      onChange={(e) => setNewExtracurricular(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        if (!newExtracurricular.trim()) return;
                        setExtracurriculars([...extracurriculars, newExtracurricular.trim()]);
                        setNewExtracurricular('');
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="divide-y border rounded-md">
                    {extracurriculars.length > 0 ? (
                      extracurriculars.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between px-3 py-2 text-sm">
                          <span>{item}</span>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setExtracurriculars(extracurriculars.filter((_, i) => i !== idx))}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p className="p-4 text-xs text-muted-foreground text-center">No extracurricular activities logged yet.</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 3: CAREER, RESUME BUILDER, SKILLS & PORTFOLIO */}
          <TabsContent value="career" className="mt-6 space-y-6">
            {/* Resume Upload + Skills */}
            <div className="grid md:grid-cols-2 gap-6 print:hidden">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> Resume / CV Attachment</CardTitle>
                  <CardDescription>Upload your PDF resume for instant placement applications.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Label htmlFor="resume-upload" className="block">
                    <div className="border border-dashed rounded-lg p-5 text-center cursor-pointer hover:bg-muted/40 transition-colors">
                      <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm font-medium">{resumeData.resumeFileName || 'Click to upload Resume (PDF / DOCX)'}</p>
                      <p className="text-xs text-muted-foreground mt-1">Max 600 KB or link an external portfolio PDF</p>
                    </div>
                    <input id="resume-upload" type="file" accept=".pdf,.doc,.docx,.txt" className="hidden" onChange={(e) => handleFileUpload(e, 'resume')} />
                  </Label>
                  {resumeData.resumeFileUrl && (
                    <div className="flex items-center justify-between border rounded-md px-3 py-2 text-sm">
                      <span className="truncate font-medium">{resumeData.resumeFileName || 'Uploaded Resume'}</span>
                      <a href={resumeData.resumeFileUrl} download={resumeData.resumeFileName || 'resume.pdf'} className="text-primary text-xs font-medium hover:underline">
                        Download
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><ThumbsUp className="h-4 w-4 text-primary" /> Skills & Endorsements</CardTitle>
                  <CardDescription>Add verified technical and leadership skills.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input placeholder="e.g. TypeScript, Python, System Design" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} />
                    <Button type="button" variant="outline" onClick={handleAddSkill}><Plus className="h-4 w-4" /></Button>
                  </div>
                  <div className="divide-y border rounded-md max-h-48 overflow-y-auto">
                    {skills.length > 0 ? (
                      skills.map((skill) => {
                        const endorsement = endorsements.find((e) => e.skill === skill);
                        const count = endorsement?.count || 0;
                        return (
                          <div key={skill} className="flex items-center justify-between px-3 py-2 text-sm">
                            <span className="font-medium">{skill}</span>
                            <div className="flex items-center gap-2">
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs tabular-nums" onClick={() => handleEndorseSkill(skill)}>
                                <ThumbsUp className="h-3 w-3 mr-1" /> {count}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setSkills(skills.filter((s) => s !== skill))}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="p-4 text-xs text-muted-foreground text-center">No skills added yet.</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Interactive Resume Builder with Templates */}
            <Card className="border">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                <div>
                  <CardTitle className="text-base">Interactive Resume Builder</CardTitle>
                  <CardDescription>Choose a template, edit experience, and print directly to PDF.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={resumeData.template}
                    onValueChange={(v: 'modern' | 'classic' | 'technical') => setResumeData({ ...resumeData, template: v })}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="modern">Modern Template</SelectItem>
                      <SelectItem value="classic">Classic Academic</SelectItem>
                      <SelectItem value="technical">Technical Compact</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="h-4 w-4 mr-2" /> Print / PDF
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid lg:grid-cols-2 gap-6">
                <div className="space-y-4 print:hidden">
                  <div className="space-y-1.5">
                    <Label>Professional Summary</Label>
                    <Textarea
                      rows={3}
                      value={resumeData.summary || ''}
                      onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                      placeholder="Concise 2-sentence career summary..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Degree</Label>
                      <Input
                        value={resumeData.education?.degree || ''}
                        onChange={(e) => setResumeData({ ...resumeData, education: { ...resumeData.education!, degree: e.target.value } })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Graduation Year</Label>
                      <Input
                        value={resumeData.education?.graduationYear || ''}
                        onChange={(e) => setResumeData({ ...resumeData, education: { ...resumeData.education!, graduationYear: e.target.value } })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <Label className="font-semibold">Experience & Internships</Label>
                    <Button type="button" size="sm" variant="outline" onClick={handleAddExperience}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Role
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {(resumeData.experience || []).map((exp, idx) => (
                      <div key={exp.id} className="border rounded-md p-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="Role"
                            value={exp.role}
                            onChange={(e) => {
                              const next = [...(resumeData.experience || [])];
                              next[idx] = { ...exp, role: e.target.value };
                              setResumeData({ ...resumeData, experience: next });
                            }}
                          />
                          <Input
                            placeholder="Organization"
                            value={exp.organization}
                            onChange={(e) => {
                              const next = [...(resumeData.experience || [])];
                              next[idx] = { ...exp, organization: e.target.value };
                              setResumeData({ ...resumeData, experience: next });
                            }}
                          />
                        </div>
                        <Input
                          placeholder="Period (e.g. Summer 2025)"
                          value={exp.period}
                          onChange={(e) => {
                            const next = [...(resumeData.experience || [])];
                            next[idx] = { ...exp, period: e.target.value };
                            setResumeData({ ...resumeData, experience: next });
                          }}
                        />
                        <Textarea
                          rows={2}
                          placeholder="Key impact & deliverables..."
                          value={exp.highlights}
                          onChange={(e) => {
                            const next = [...(resumeData.experience || [])];
                            next[idx] = { ...exp, highlights: e.target.value };
                            setResumeData({ ...resumeData, experience: next });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Resume Preview */}
                <div
                  className={`border rounded-lg p-6 bg-white text-slate-900 space-y-4 ${
                    resumeData.template === 'classic'
                      ? 'font-serif'
                      : resumeData.template === 'technical'
                      ? 'font-mono text-xs'
                      : 'font-sans'
                  }`}
                >
                  <div className={`pb-3 ${resumeData.template === 'modern' ? 'border-b-2 border-slate-900' : 'border-b border-slate-300'}`}>
                    <h2 className="text-xl font-bold">{`${firstName} ${lastName}`.trim() || 'Student Name'}</h2>
                    <p className="text-xs text-slate-600">
                      {[email, phone, department].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  {resumeData.summary && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Summary</h3>
                      <p className="text-xs leading-relaxed">{resumeData.summary}</p>
                    </div>
                  )}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Education</h3>
                    <p className="text-xs font-semibold">{resumeData.education?.degree}</p>
                    <p className="text-xs text-slate-600">
                      {resumeData.education?.institution} · Class of {resumeData.education?.graduationYear} · GPA {gpa}
                    </p>
                  </div>
                  {(resumeData.experience?.length || 0) > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Experience</h3>
                      <div className="space-y-2">
                        {resumeData.experience?.map((exp) => (
                          <div key={exp.id}>
                            <div className="flex justify-between text-xs font-semibold">
                              <span>{exp.role} — {exp.organization}</span>
                              <span className="text-slate-500 tabular-nums">{exp.period}</span>
                            </div>
                            {exp.highlights && <p className="text-xs text-slate-700 mt-0.5">{exp.highlights}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {projects.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Selected Projects</h3>
                      <div className="space-y-1.5">
                        {projects.slice(0, 3).map((p) => (
                          <div key={p.id} className="text-xs">
                            <span className="font-semibold">{p.title}</span> — {p.description}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {skills.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Skills</h3>
                      <p className="text-xs">{skills.join(' · ')}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Portfolio Projects & Certifications */}
            <div className="grid md:grid-cols-2 gap-6 print:hidden">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><FolderGit2 className="h-4 w-4 text-primary" /> Portfolio Projects</CardTitle>
                  <CardDescription>Showcase engineering, design, or research work.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 border rounded-md p-3">
                    <Input placeholder="Project Title" value={projTitle} onChange={(e) => setProjTitle(e.target.value)} />
                    <Textarea rows={2} placeholder="Brief description & outcome..." value={projDesc} onChange={(e) => setProjDesc(e.target.value)} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Tech stack (React, Python)" value={projTech} onChange={(e) => setProjTech(e.target.value)} />
                      <Input placeholder="Live / Repo URL" value={projLink} onChange={(e) => setProjLink(e.target.value)} />
                    </div>
                    <Button type="button" size="sm" variant="outline" className="w-full" onClick={handleAddProject}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Project
                    </Button>
                  </div>
                  <div className="divide-y border rounded-md">
                    {projects.map((p) => (
                      <div key={p.id} className="p-3 text-sm space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{p.title}</span>
                          <div className="flex items-center gap-1">
                            {p.link && (
                              <a href={p.link} target="_blank" rel="noopener noreferrer" className="text-primary p-1">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setProjects(projects.filter((x) => x.id !== p.id))}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">{p.description}</p>
                        {p.techStack.length > 0 && <p className="text-xs text-muted-foreground font-mono">{p.techStack.join(' · ')}</p>}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Briefcase className="h-4 w-4 text-primary" /> Certifications</CardTitle>
                  <CardDescription>Track verified courses and industry credentials.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 border rounded-md p-3">
                    <Input placeholder="Certification Name (e.g. AWS Cloud Practitioner)" value={certName} onChange={(e) => setCertName(e.target.value)} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Issuer (Amazon / Coursera)" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} />
                      <Input placeholder="Year / Date" value={certDate} onChange={(e) => setCertDate(e.target.value)} />
                    </div>
                    <Button type="button" size="sm" variant="outline" className="w-full" onClick={handleAddCert}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Certification
                    </Button>
                  </div>
                  <div className="divide-y border rounded-md">
                    {certifications.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 text-sm">
                        <div>
                          <p className="font-medium">{c.name}</p>
                          <p className="text-xs text-muted-foreground">{c.issuer} · {c.date}</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCertifications(certifications.filter((x) => x.id !== c.id))}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 4: PREFERENCES & TOPICS */}
          <TabsContent value="preferences" className="mt-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">News Feed Interests</CardTitle>
                  <CardDescription>Select topics to personalize your Campus News feed.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {AVAILABLE_TOPICS.map((topic) => {
                    const active = followedTopics.includes(topic);
                    return (
                      <div key={topic} className="flex items-center space-x-2">
                        <Checkbox
                          id={`topic-${topic}`}
                          checked={active}
                          onCheckedChange={(checked) => {
                            setFollowedTopics(checked ? [...followedTopics, topic] : followedTopics.filter((t) => t !== topic));
                          }}
                        />
                        <Label htmlFor={`topic-${topic}`}>{topic}</Label>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card className="border">
                <CardHeader>
                  <CardTitle className="text-base">Notification Channels</CardTitle>
                  <CardDescription>Control how event reminders and urgent alerts reach you.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="pref-email"
                      checked={notifPrefs.email}
                      onCheckedChange={(c) => setNotifPrefs({ ...notifPrefs, email: !!c })}
                    />
                    <Label htmlFor="pref-email">Email Confirmations & Event Summaries</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="pref-reminders"
                      checked={notifPrefs.eventReminders}
                      onCheckedChange={(c) => setNotifPrefs({ ...notifPrefs, eventReminders: !!c })}
                    />
                    <Label htmlFor="pref-reminders">Automated 24h & 1h Event Reminders</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="pref-deadlines"
                      checked={notifPrefs.deadlineAlerts}
                      onCheckedChange={(c) => setNotifPrefs({ ...notifPrefs, deadlineAlerts: !!c })}
                    />
                    <Label htmlFor="pref-deadlines">Placement & Recruitment Deadline Alerts</Label>
                  </div>
                  <div className="pt-2 border-t space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">Browser &amp; Demo Push Alerts</p>
                        <p className="text-xs text-muted-foreground">Instant alerts for emergency notices &amp; ticket receipts.</p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          const res = await requestBrowserPushPermission();
                          setNotifPrefs({ ...notifPrefs, push: true });
                          if (res === 'granted') {
                            toast({ title: 'Push Notifications Active' });
                          } else {
                            localStorage.setItem('campora_demo_push', 'enabled');
                            toast({
                              title: 'In-App Demo Push Active',
                              description: 'Simulated push banners will appear inside the app.',
                            });
                          }
                        }}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Enable Push
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={async () => {
                        if (!user) return;
                        await dispatchAppNotification(
                          firestore,
                          universityId,
                          {
                            userId: user.uid,
                            title: 'Demo Notification Test',
                            message: 'In-app notifications, Demo Push, and the Demo Email Outbox are all working.',
                            type: 'system',
                            link: '/profile?tab=preferences',
                            channel: 'in-app',
                          },
                          {
                            emailTo: email || user.email || university.email || 'student@university.edu',
                            emailSubject: `${university.shortName || university.name} — Demo Notification Test`,
                            pushTitle: 'Demo Push Working',
                          }
                        );
                        toast({
                          title: 'Test Alert Sent',
                          description: 'Check the notification bell and Demo Email Outbox in the header.',
                        });
                      }}
                    >
                      <Mail className="h-3.5 w-3.5 mr-1.5" /> Send Test Demo Email &amp; Push
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
