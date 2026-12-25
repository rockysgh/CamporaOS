'use client';

import { useParams } from 'next/navigation';
import { doc } from 'firebase/firestore';
import { AppHeader } from '@/components/layout/header';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { StudentDashboardView } from '@/features/dashboards/StudentDashboardView';
import { AdminDashboardView } from '@/features/dashboards/AdminDashboardView';
import { SuperAdminDashboardView } from '@/features/dashboards/SuperAdminDashboardView';
import { FacultyDashboardView } from '@/features/dashboards/FacultyDashboardView';
import { PlacementOfficerDashboardView } from '@/features/dashboards/PlacementOfficerDashboardView';
import { SocietyHeadDashboardView } from '@/features/dashboards/SocietyHeadDashboardView';
import { EventsOrganizerDashboardView } from '@/features/dashboards/EventsOrganizerDashboardView';
import { LibraryHeadDashboardView } from '@/features/dashboards/LibraryHeadDashboardView';
import type { User } from '@/types/campus';

export default function UnifiedDashboardPage() {
  const params = useParams<{ role?: string[] }>();
  const roleSlug = params?.role?.[0];
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const profileRef = useMemoFirebase(
    () => (user && !roleSlug ? doc(firestore, 'users', user.uid) : null),
    [firestore, user, roleSlug]
  );
  const { data: profile, isLoading: isProfileLoading } = useDoc<User>(profileRef);

  if (roleSlug === 'admin') return <AdminDashboardView />;
  if (roleSlug === 'super-admin') return <SuperAdminDashboardView />;
  if (roleSlug === 'faculty') return <FacultyDashboardView />;
  if (roleSlug === 'placement') return <PlacementOfficerDashboardView />;
  if (roleSlug === 'society') return <SocietyHeadDashboardView />;
  if (roleSlug === 'organizer') return <EventsOrganizerDashboardView />;
  if (roleSlug === 'library') return <LibraryHeadDashboardView />;
  if (roleSlug === 'student') return <StudentDashboardView />;

  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center p-4 text-sm text-muted-foreground">
          Loading dashboard...
        </main>
      </div>
    );
  }

  switch (profile?.role) {
    case 'SuperAdmin':
      return <SuperAdminDashboardView />;
    case 'Admin':
      return <AdminDashboardView />;
    case 'Faculty':
      return <FacultyDashboardView />;
    case 'Placement Officer':
      return <PlacementOfficerDashboardView />;
    case 'Society Head':
      return <SocietyHeadDashboardView />;
    case 'Events Organizer':
      return <EventsOrganizerDashboardView />;
    case 'Library Head':
      return <LibraryHeadDashboardView />;
    case 'Student':
    default:
      return <StudentDashboardView />;
  }
}
