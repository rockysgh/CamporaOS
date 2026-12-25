'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  PlusCircle,
  Settings,
  UserCheck,
  UserCircle,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandLogo } from '@/components/brand-logo';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { UserRole } from '@/types/campus';

export interface RoleNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface RoleNavConfig {
  rootHref: string;
  mobileTitle?: string;
  brandSubtitle?: string;
  items: RoleNavItem[];
}

const ROLE_NAV_CONFIG: Record<UserRole, RoleNavConfig> = {
  Student: {
    rootHref: '/dashboard',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/events', icon: CalendarDays, label: 'Events' },
      { href: '/societies', icon: Users, label: 'Societies' },
      { href: '/placements', icon: Briefcase, label: 'Placements' },
      { href: '/announcements', icon: Megaphone, label: 'News' },
      { href: '/resources', icon: BookOpen, label: 'Resources' },
      { href: '/support', icon: LifeBuoy, label: 'Support' },
      { href: '/profile', icon: UserCircle, label: 'Profile' },
    ],
  },
  Admin: {
    rootHref: '/dashboard/admin',
    items: [
      { href: '/dashboard/admin', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/admin/users', icon: Users, label: 'Users & Roles' },
      { href: '/announcements', icon: Megaphone, label: 'News' },
      { href: '/admin/support', icon: LifeBuoy, label: 'Support' },
      { href: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
      { href: '/admin/settings', icon: Settings, label: 'Settings' },
    ],
  },
  SuperAdmin: {
    rootHref: '/dashboard/super-admin',
    brandSubtitle: 'Root',
    items: [
      { href: '/dashboard/super-admin', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/admin/users', icon: Users, label: 'Users & Roles' },
      { href: '/announcements', icon: Megaphone, label: 'News' },
      { href: '/admin/support', icon: LifeBuoy, label: 'Support' },
      { href: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
      { href: '/admin/settings', icon: Settings, label: 'Settings' },
    ],
  },
  Faculty: {
    rootHref: '/dashboard/faculty',
    mobileTitle: 'Faculty Hub',
    items: [
      { href: '/dashboard/faculty', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/faculty/courses', icon: BookOpen, label: 'Courses' },
      { href: '/announcements', icon: Megaphone, label: 'News' },
      { href: '/resources', icon: BookOpen, label: 'Resources' },
      { href: '/support', icon: LifeBuoy, label: 'Queries' },
      { href: '/profile', icon: UserCircle, label: 'Profile' },
    ],
  },
  'Placement Officer': {
    rootHref: '/dashboard/placement',
    mobileTitle: 'Placement Hub',
    items: [
      { href: '/dashboard/placement', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/placements', icon: Briefcase, label: 'Job Board' },
      { href: '/dashboard/placement?tab=pipeline', icon: UserCheck, label: 'Pipeline' },
      { href: '/dashboard/placement?tab=interviews', icon: Building2, label: 'Interviews' },
      { href: '/profile', icon: UserCircle, label: 'Profile' },
    ],
  },
  'Society Head': {
    rootHref: '/dashboard/society',
    mobileTitle: 'Society Hub',
    items: [
      { href: '/dashboard/society', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/societies', icon: Users, label: 'Directory' },
      { href: '/dashboard/society?tab=recruitment', icon: UserPlus, label: 'Recruitment' },
      { href: '/events', icon: CalendarDays, label: 'Events' },
      { href: '/profile', icon: UserCircle, label: 'Profile' },
    ],
  },
  'Events Organizer': {
    rootHref: '/dashboard/organizer',
    mobileTitle: 'Events Console',
    items: [
      { href: '/dashboard/organizer', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/events', icon: CalendarDays, label: 'All Events' },
      { href: '/events/create', icon: PlusCircle, label: 'Create Event' },
      { href: '/announcements', icon: Megaphone, label: 'News' },
      { href: '/profile', icon: UserCircle, label: 'Profile' },
    ],
  },
  'Library Head': {
    rootHref: '/dashboard/library',
    mobileTitle: 'Library Center',
    items: [
      { href: '/dashboard/library', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/resources', icon: BookOpen, label: 'Catalog & Resources' },
      { href: '/announcements', icon: Megaphone, label: 'Announcements' },
      { href: '/profile', icon: UserCircle, label: 'Profile' },
    ],
  },
};

function getConfigForRole(role?: string | null): RoleNavConfig {
  if (role && role in ROLE_NAV_CONFIG) {
    return ROLE_NAV_CONFIG[role as UserRole];
  }
  return ROLE_NAV_CONFIG.Student;
}

function isNavItemActive(pathname: string, itemHref: string, rootHref: string): boolean {
  if (itemHref.includes('?')) {
    return false;
  }
  return pathname === itemHref || (itemHref !== rootHref && pathname.startsWith(itemHref));
}

export function RoleNav({ role }: { role?: string | null }) {
  const pathname = usePathname();
  const config = getConfigForRole(role);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const moreMeasureRef = useRef<HTMLSpanElement>(null);
  const [visibleCount, setVisibleCount] = useState<number>(config.items.length);

  const recalculate = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const availableWidth = container.clientWidth;
    if (availableWidth <= 0) return;

    const gap = window.innerWidth >= 1024 ? 8 : 4;
    const widths = config.items.map((_, index) => itemRefs.current[index]?.offsetWidth ?? 0);
    if (widths.some((w) => w === 0)) return;

    const totalAllWidth =
      widths.reduce((sum, w) => sum + w, 0) + Math.max(0, widths.length - 1) * gap;

    if (totalAllWidth <= availableWidth) {
      setVisibleCount(config.items.length);
      return;
    }

    const moreWidth = (moreMeasureRef.current?.offsetWidth ?? 88) + gap;
    let usedWidth = 0;
    let count = 0;

    for (let i = 0; i < widths.length; i++) {
      const nextWidth = widths[i] + (i > 0 ? gap : 0);
      if (usedWidth + nextWidth + moreWidth <= availableWidth) {
        usedWidth += nextWidth;
        count++;
      } else {
        break;
      }
    }

    setVisibleCount(Math.max(1, count));
  }, [config.items]);

  useLayoutEffect(() => {
    recalculate();
  }, [recalculate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      recalculate();
    });
    observer.observe(container);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => recalculate()).catch(() => {});
    }

    return () => observer.disconnect();
  }, [recalculate]);

  const visibleItems = config.items.slice(0, visibleCount);
  const overflowItems = config.items.slice(visibleCount);
  const hasActiveOverflow = overflowItems.some((item) =>
    isNavItemActive(pathname, item.href, config.rootHref)
  );

  return (
    <div ref={containerRef} className="relative flex w-full min-w-0 items-center justify-center overflow-hidden">
      {/* Hidden off-flow strip used solely to measure exact nav item widths */}
      <div
        aria-hidden="true"
        className="pointer-events-none invisible fixed -top-[9999px] -left-[9999px] flex items-center gap-1 lg:gap-2 text-sm font-medium whitespace-nowrap"
      >
        {config.items.map((item, index) => (
          <span
            key={`measure-${item.href}-${item.label}`}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            className="px-2.5 py-1.5 rounded-md inline-flex items-center gap-1.5 shrink-0"
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </span>
        ))}
        <span
          ref={moreMeasureRef}
          className="px-2.5 py-1.5 rounded-md inline-flex items-center gap-1 shrink-0"
        >
          More
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </span>
      </div>

      <nav className="flex items-center justify-center gap-1 lg:gap-2 text-sm font-medium">
        {visibleItems.map((item) => {
          const active = isNavItemActive(pathname, item.href, config.rootHref);
          return (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              className={cn(
                'transition-colors hover:text-primary px-2.5 py-1.5 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0',
                active ? 'text-primary bg-muted' : 'text-muted-foreground'
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}

        {overflowItems.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'transition-colors hover:text-primary px-2.5 py-1.5 rounded-md flex items-center gap-1 whitespace-nowrap shrink-0 focus:outline-none',
                  hasActiveOverflow ? 'text-primary bg-muted' : 'text-muted-foreground'
                )}
              >
                More
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {overflowItems.map((item) => {
                const active = isNavItemActive(pathname, item.href, config.rootHref);
                return (
                  <DropdownMenuItem key={`more-${item.href}-${item.label}`} asChild>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-2 cursor-pointer',
                        active && 'text-primary font-semibold bg-muted/60'
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </nav>
    </div>
  );
}

export function RoleMobileNav({
  role,
  customName,
  customLogoUrl,
}: {
  role?: string | null;
  customName?: string;
  customLogoUrl?: string;
}) {
  const pathname = usePathname();
  const config = getConfigForRole(role);

  return (
    <nav className="grid gap-1.5 text-base sm:text-lg font-medium">
      {config.mobileTitle ? (
        <div className="flex items-center gap-2 text-lg font-semibold mb-3 px-3">
          <span className="text-primary">{config.mobileTitle}</span>
        </div>
      ) : (
        <Link href={config.rootHref} className="flex items-center gap-2 text-lg font-semibold mb-3 px-3">
          <BrandLogo
            size="md"
            subtitle={config.brandSubtitle}
            customName={customName}
            customLogoUrl={customLogoUrl}
          />
        </Link>
      )}
      {config.items.map((item) => {
        const active = isNavItemActive(pathname, item.href, config.rootHref);
        return (
          <Link
            key={`${item.href}-${item.label}`}
            href={item.href}
            className={cn(
              'flex items-center gap-3.5 rounded-xl px-3 py-2.5 transition-all hover:text-primary',
              active ? 'bg-muted text-primary' : 'text-muted-foreground'
            )}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
