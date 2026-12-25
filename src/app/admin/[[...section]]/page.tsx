'use client';

import { useParams } from 'next/navigation';
import { doc } from 'firebase/firestore';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { AdminDashboardView } from '@/features/dashboards/AdminDashboardView';
import { SuperAdminDashboardView } from '@/features/dashboards/SuperAdminDashboardView';
import { UserManagementView } from '@/features/admin/UserManagementView';
import { SupportManagementView } from '@/features/admin/SupportManagementView';
import { AnalyticsOverviewView } from '@/features/admin/AnalyticsOverviewView';
import { AdminSettingsView } from '@/features/admin/AdminSettingsView';
import { UniversityDetailsView } from '@/features/admin/UniversityDetailsView';
import { AnnouncementsView } from '@/features/announcements/AnnouncementsView';
import type { User } from '@/types/campus';

export default function UnifiedAdminPage() {
  const params = useParams<{ section?: string[] }>();
  const section = params?.section?.[0];
  const { user } = useUser();
  const firestore = useFirestore();

  const profileRef = useMemoFirebase(
    () => (user && !section ? doc(firestore, 'users', user.uid) : null),
    [firestore, user, section]
  );
  const { data: profile } = useDoc<User>(profileRef);

  switch (section) {
    case 'users':
      return <UserManagementView />;
    case 'support':
      return <SupportManagementView />;
    case 'analytics':
      return <AnalyticsOverviewView />;
    case 'settings':
      return <AdminSettingsView />;
    case 'university':
    case 'univdetails':
      return <UniversityDetailsView />;
    case 'announcements':
      return <AnnouncementsView />;
    default:
      return profile?.role === 'SuperAdmin' ? <SuperAdminDashboardView /> : <AdminDashboardView />;
  }
}
