import React from 'react';
import { cn } from '@/lib/utils';

type LogoSize = 'sm' | 'md' | 'lg' | 'xl';

const markSizes: Record<LogoSize, string> = {
  sm: 'h-6 w-6',
  md: 'h-7 w-7',
  lg: 'h-9 w-9',
  xl: 'h-16 w-16',
};

const textSizes: Record<LogoSize, string> = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-xl',
  xl: 'text-3xl',
};

export function CamporaMark({
  className,
  size = 'md',
}: {
  className?: string;
  size?: LogoSize;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(markSizes[size], 'shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="campora-os-bg" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="55%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="campora-os-highlight" x1="8" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* OS App Tile Base */}
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#campora-os-bg)" />
      <rect x="2.75" y="2.75" width="34.5" height="34.5" rx="9.25" stroke="url(#campora-os-highlight)" strokeWidth="1.5" />

      {/* Architectural "C" Arc representing unified campus ring */}
      <path
        d="M25.8 13.4C24.1 11.7 21.8 10.7 19.2 10.7C13.9 10.7 9.7 14.9 9.7 20C9.7 25.1 13.9 29.3 19.2 29.3C21.8 29.3 24.1 28.3 25.8 26.6"
        stroke="white"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Inner OS Core Bar & Connected Campus Nodes */}
      <path
        d="M19.5 20H28.5"
        stroke="white"
        strokeOpacity="0.92"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="28.5" cy="13" r="2.3" fill="#A5F3FC" />
      <circle cx="28.5" cy="20" r="2.4" fill="white" />
      <circle cx="28.5" cy="27" r="2.3" fill="#DDD6FE" />
    </svg>
  );
}

export function BrandLogo({
  size = 'md',
  iconOnly = false,
  subtitle,
  customName,
  customLogoUrl,
  className,
  textClassName,
}: {
  size?: LogoSize;
  iconOnly?: boolean;
  subtitle?: string;
  customName?: string;
  customLogoUrl?: string;
  className?: string;
  textClassName?: string;
}) {
  const hasCustomBranding = Boolean(customName || customLogoUrl);

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {customLogoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={customLogoUrl}
          alt={customName || 'College Logo'}
          className={cn(markSizes[size], 'shrink-0 rounded-lg object-cover border bg-background')}
        />
      ) : (
        <CamporaMark size={size} />
      )}
      {!iconOnly && (
        <span className={cn('inline-flex items-center gap-1.5 font-headline font-bold tracking-tight text-foreground', textSizes[size], textClassName)}>
          {hasCustomBranding && customName ? (
            <>
              <span className="truncate max-w-[150px] sm:max-w-[190px] lg:max-w-[220px] xl:max-w-[260px]">{customName}</span>
              <span className="font-mono text-[0.65em] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 leading-none shrink-0">
                Campus
              </span>
            </>
          ) : (
            <>
              <span>Campora</span>
              <span className="font-mono text-[0.7em] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 leading-none">
                OS
              </span>
              {subtitle && (
                <span className="text-xs font-normal text-muted-foreground ml-0.5">({subtitle})</span>
              )}
            </>
          )}
        </span>
      )}
    </span>
  );
}
