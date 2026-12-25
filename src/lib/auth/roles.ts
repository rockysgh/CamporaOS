import type { UserRole } from '@/types/campus';

export const BOOTSTRAP_ADMIN_EMAILS = [
  'reachtorishab@gmail.com',
  'reachtorishab03@gmail.com',
];

export const ALL_USER_ROLES: readonly UserRole[] = [
  'Student',
  'Faculty',
  'Admin',
  'SuperAdmin',
  'Placement Officer',
  'Society Head',
  'Events Organizer',
  'Library Head',
];

export const STAFF_ROLES: UserRole[] = [
  'Admin',
  'SuperAdmin',
  'Faculty',
  'Placement Officer',
  'Society Head',
  'Events Organizer',
  'Library Head',
];

export function normalizeEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

export function sanitizeEmailKey(email?: string | null): string {
  return normalizeEmail(email)
    .replace(/@/g, '_at_')
    .replace(/[^a-z0-9._-]/g, '_');
}

export function isBootstrapAdminEmail(email?: string | null): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return BOOTSTRAP_ADMIN_EMAILS.includes(normalized);
}

export function isStaffRole(role?: string | null): boolean {
  if (!role) return false;
  return STAFF_ROLES.includes(role as UserRole);
}

export function getDashboardPathForRole(role?: string | null): string {
  switch (role) {
    case 'SuperAdmin':
      return '/dashboard/super-admin';
    case 'Admin':
      return '/dashboard/admin';
    case 'Faculty':
      return '/dashboard/faculty';
    case 'Placement Officer':
      return '/dashboard/placement';
    case 'Society Head':
      return '/dashboard/society';
    case 'Events Organizer':
      return '/dashboard/organizer';
    case 'Library Head':
      return '/dashboard/library';
    case 'Student':
    default:
      return '/dashboard';
  }
}

export function getProfilePathForRole(_role?: string | null): string {
  return '/profile';
}

export function getSupportPathForRole(role?: string | null): string {
  if (role === 'SuperAdmin' || role === 'Admin') return '/admin/support';
  return '/support';
}
