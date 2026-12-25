#!/usr/bin/env node
/**
 * Local Playwright Screenshot Exporter for Campora OS
 *
 * Exports full-page PNG screenshots of every page on the website into ./screenshots/
 * and generates ./screenshots/index.html so you can browse all captures offline.
 *
 * Prerequisites (run once on your computer):
 *   npm install --no-save playwright
 *   npx playwright install chromium
 *
 * Usage examples:
 *   1) Public pages only (against deployed or local URL):
 *      node scripts/export-screenshots.mjs --url=https://ais-dev-buspr2glnadrdr4gdz5abl-715008906409.asia-southeast1.run.app
 *
 *   2) All pages with Email & Password sign-in:
 *      LOGIN_EMAIL="you@example.com" LOGIN_PASSWORD="your-password" node scripts/export-screenshots.mjs --url=https://ais-dev-buspr2glnadrdr4gdz5abl-715008906409.asia-southeast1.run.app
 *
 *   3) All pages with interactive login (Google / College SSO / manual sign-in):
 *      node scripts/export-screenshots.mjs --url=https://ais-dev-buspr2glnadrdr4gdz5abl-715008906409.asia-southeast1.run.app --interactive
 *
 *   4) Include mobile screenshots (390x844) in addition to desktop (1440x900):
 *      node scripts/export-screenshots.mjs --mobile
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const args = process.argv.slice(2);
const getArg = (prefix) => {
  const match = args.find((a) => a.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
};
const hasFlag = (flag) => args.includes(flag);

const BASE_URL = (
  getArg('--url=') ||
  process.env.BASE_URL ||
  'http://localhost:3000'
).replace(/\/+$/, '');

const OUT_DIR = path.resolve(
  getArg('--out=') || process.env.OUT_DIR || './screenshots'
);
const LOGIN_EMAIL = getArg('--email=') || process.env.LOGIN_EMAIL || '';
const LOGIN_PASSWORD = getArg('--password=') || process.env.LOGIN_PASSWORD || '';
const INTERACTIVE = hasFlag('--interactive');
const INCLUDE_MOBILE = hasFlag('--mobile');
const INCLUDE_AUTH_WITHOUT_LOGIN = hasFlag('--include-auth');

const PUBLIC_ROUTES = [
  { name: '01-home', path: '/', label: 'Home / Landing Page' },
  { name: '02-login', path: '/login', label: 'Login Page' },
  { name: '03-signup', path: '/signup', label: 'Sign Up Page' },
  { name: '04-forgot-password', path: '/forgot-password', label: 'Forgot Password' },
  { name: '05-faq', path: '/faq', label: 'FAQ' },
  { name: '06-privacy', path: '/privacy', label: 'Privacy Policy' },
  { name: '07-terms', path: '/terms', label: 'Terms of Service' },
];

const AUTH_ROUTES = [
  { name: '08-dashboard-auto', path: '/dashboard', label: 'Role Auto-Redirect Dashboard' },
  { name: '09-dashboard-student', path: '/dashboard/student', label: 'Student Dashboard' },
  { name: '10-dashboard-faculty', path: '/dashboard/faculty', label: 'Faculty Dashboard' },
  { name: '11-dashboard-placement', path: '/dashboard/placement', label: 'Placement Officer Dashboard' },
  { name: '12-dashboard-society', path: '/dashboard/society', label: 'Society Head Dashboard' },
  { name: '13-dashboard-organizer', path: '/dashboard/organizer', label: 'Events Organizer Dashboard' },
  { name: '14-dashboard-library', path: '/dashboard/library', label: 'Library Head Dashboard' },
  { name: '15-dashboard-admin', path: '/dashboard/admin', label: 'College Admin Dashboard' },
  { name: '16-dashboard-super-admin', path: '/dashboard/super-admin', label: 'SuperAdmin Dashboard' },
  { name: '17-admin-university', path: '/admin/university', label: 'Admin — College & University Settings' },
  { name: '18-admin-users', path: '/admin/users', label: 'Admin — User & Role Management' },
  { name: '19-admin-support', path: '/admin/support', label: 'Admin — Support Tickets' },
  { name: '20-admin-analytics', path: '/admin/analytics', label: 'Admin — Campus Analytics' },
  { name: '21-admin-settings', path: '/admin/settings', label: 'Admin — SSO & Platform Settings' },
  { name: '22-announcements', path: '/announcements', label: 'Announcements & Notices' },
  { name: '23-events', path: '/events', label: 'Events Catalog', discoverLinkPrefix: '/events/', excludeSuffix: '/create', detailName: '24-event-detail', detailLabel: 'Event Detail Page' },
  { name: '25-events-create', path: '/events/create', label: 'Create Event' },
  { name: '26-societies', path: '/societies', label: 'Societies & Clubs', discoverLinkPrefix: '/societies/', detailName: '27-society-detail', detailLabel: 'Society Detail Page' },
  { name: '28-placements', path: '/placements', label: 'Placements & Career Hub' },
  { name: '29-resources', path: '/resources', label: 'Academic & Library Resources' },
  { name: '30-support', path: '/support', label: 'Student Support Center' },
  { name: '31-faculty-courses', path: '/faculty/courses', label: 'Faculty — My Courses' },
  { name: '32-faculty-students', path: '/faculty/students', label: 'Faculty — Student Roster' },
  { name: '33-profile-personal', path: '/profile?tab=personal', label: 'Profile — Personal & College Info' },
  { name: '34-profile-academic', path: '/profile?tab=academic', label: 'Profile — Academic & Activities' },
  { name: '35-profile-career', path: '/profile?tab=career', label: 'Profile — Resume & Portfolio' },
  { name: '36-profile-preferences', path: '/profile?tab=preferences', label: 'Profile — Preferences' },
];

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    console.error(
      '\nPlaywright is not installed yet.\nRun these commands once on your computer:\n\n' +
        '  npm install --no-save playwright\n' +
        '  npx playwright install chromium\n'
    );
    process.exit(1);
  }
}

function waitForEnter(promptText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(promptText, () => {
      rl.close();
      resolve();
    });
  });
}

async function capturePage(page, routePath, outputFile) {
  const url = `${BASE_URL}${routePath}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  // Allow client-side Firestore listeners and animations to settle.
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(1200);
  await page.screenshot({ path: outputFile, fullPage: true });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildGalleryHtml(entries) {
  const cards = entries
    .map(
      (entry) => `
      <article class="card">
        <div class="meta">
          <div>
            <h2>${escapeHtml(entry.label)}</h2>
            <code>${escapeHtml(entry.path)}</code>
          </div>
          <a href="${escapeHtml(entry.file)}" download="${escapeHtml(entry.file)}">Download PNG</a>
        </div>
        <a href="${escapeHtml(entry.file)}" target="_blank" rel="noopener">
          <img src="${escapeHtml(entry.file)}" alt="${escapeHtml(entry.label)}" loading="lazy" />
        </a>
      </article>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Campora OS — Website Screenshots</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0b1220; color: #e2e8f0; margin: 0; padding: 24px; }
    header { max-width: 1400px; margin: 0 auto 24px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 12px; border-bottom: 1px solid #1e293b; padding-bottom: 16px; }
    h1 { margin: 0; font-size: 22px; }
    .sub { color: #94a3b8; font-size: 13px; }
    .grid { max-width: 1400px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 20px; }
    .card { background: #111a2e; border: 1px solid #1e293b; border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; }
    .meta { padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1px solid #1e293b; }
    .meta h2 { margin: 0 0 2px; font-size: 14px; }
    .meta code { font-size: 12px; color: #60a5fa; }
    .meta a { color: #93c5fd; font-size: 12px; text-decoration: none; border: 1px solid #2563eb; padding: 4px 8px; border-radius: 6px; white-space: nowrap; }
    .meta a:hover { background: #1d4ed8; color: #fff; }
    img { width: 100%; height: auto; display: block; background: #fff; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Campora OS — Exported Screenshots</h1>
      <div class="sub">Source: ${escapeHtml(BASE_URL)} · ${entries.length} captures · Generated ${new Date().toISOString()}</div>
    </div>
  </header>
  <main class="grid">
    ${cards}
  </main>
</body>
</html>`;
}

async function main() {
  const { chromium } = await loadPlaywright();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: !INTERACTIVE });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  const captured = [];

  console.log(`\nExporting screenshots from: ${BASE_URL}`);
  console.log(`Saving PNG files to: ${OUT_DIR}\n`);

  // 1. Capture public pages before logging in (so /login and /signup show auth forms)
  for (const route of PUBLIC_ROUTES) {
    const file = `${route.name}.png`;
    process.stdout.write(`  [Desktop] ${route.path} -> ${file} ... `);
    try {
      await capturePage(page, route.path, path.join(OUT_DIR, file));
      captured.push({ ...route, file });
      console.log('OK');
    } catch (err) {
      console.log(`FAILED (${err.message})`);
    }
  }

  // 2. Sign in if credentials or --interactive was provided
  let isAuthenticated = false;
  if (INTERACTIVE) {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    console.log('\nBrowser window opened at /login.');
    await waitForEnter(
      'Sign in with College SSO or Email & Password in the browser, then press ENTER here to continue capturing all authenticated pages... '
    );
    isAuthenticated = true;
  } else if (LOGIN_EMAIL && LOGIN_PASSWORD) {
    process.stdout.write(`\nSigning in as ${LOGIN_EMAIL} ... `);
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.fill('#email', LOGIN_EMAIL);
    await page.fill('#password', LOGIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 });
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    console.log('OK');
    isAuthenticated = true;
  }

  // 3. Capture authenticated / role pages
  if (isAuthenticated || INCLUDE_AUTH_WITHOUT_LOGIN) {
    for (const route of AUTH_ROUTES) {
      const file = `${route.name}.png`;
      process.stdout.write(`  [Desktop] ${route.path} -> ${file} ... `);
      try {
        await capturePage(page, route.path, path.join(OUT_DIR, file));
        captured.push({ ...route, file });
        console.log('OK');

        if (route.discoverLinkPrefix && route.detailName) {
          const detailPath = await page.evaluate(
            ({ prefix, excludeSuffix }) => {
              const anchors = Array.from(document.querySelectorAll('a[href]'));
              for (const a of anchors) {
                const href = a.getAttribute('href') || '';
                if (
                  href.startsWith(prefix) &&
                  href.length > prefix.length &&
                  (!excludeSuffix || !href.endsWith(excludeSuffix))
                ) {
                  return href;
                }
              }
              return null;
            },
            { prefix: route.discoverLinkPrefix, excludeSuffix: route.excludeSuffix || '' }
          );

          if (detailPath) {
            const detailFile = `${route.detailName}.png`;
            process.stdout.write(`  [Desktop] ${detailPath} -> ${detailFile} ... `);
            try {
              await capturePage(page, detailPath, path.join(OUT_DIR, detailFile));
              captured.push({
                name: route.detailName,
                path: detailPath,
                label: route.detailLabel || detailPath,
                file: detailFile,
              });
              console.log('OK');
            } catch (err) {
              console.log(`FAILED (${err.message})`);
            }
          }
        }
      } catch (err) {
        console.log(`FAILED (${err.message})`);
      }
    }
  } else {
    console.log(
      '\nSkipped authenticated pages (no LOGIN_EMAIL/LOGIN_PASSWORD or --interactive specified).'
    );
    console.log(
      'To capture dashboards, admin consoles, events, and profile pages too, run with --interactive or LOGIN_EMAIL & LOGIN_PASSWORD.\n'
    );
  }

  // 4. Optional mobile viewport pass
  if (INCLUDE_MOBILE) {
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileTargets = isAuthenticated
      ? [...PUBLIC_ROUTES, ...AUTH_ROUTES]
      : PUBLIC_ROUTES;
    for (const route of mobileTargets) {
      const file = `${route.name}-mobile.png`;
      process.stdout.write(`  [Mobile]  ${route.path} -> ${file} ... `);
      try {
        await capturePage(page, route.path, path.join(OUT_DIR, file));
        captured.push({
          ...route,
          label: `${route.label} (Mobile)`,
          file,
        });
        console.log('OK');
      } catch (err) {
        console.log(`FAILED (${err.message})`);
      }
    }
  }

  const galleryPath = path.join(OUT_DIR, 'index.html');
  fs.writeFileSync(galleryPath, buildGalleryHtml(captured), 'utf8');

  await browser.close();
  console.log(`\nDone! Saved ${captured.length} screenshots.`);
  console.log(`Open gallery: ${galleryPath}\n`);
}

main().catch((err) => {
  console.error('Screenshot export failed:', err);
  process.exit(1);
});
