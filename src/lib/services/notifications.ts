'use client';

import { addDoc, collection, Firestore, serverTimestamp } from 'firebase/firestore';
import type { AppNotification } from '@/types/campus';

export interface DemoEmailEntry {
  id: string;
  to: string;
  from: string;
  subject: string;
  body: string;
  mode: 'demo' | 'live';
  createdAt: string;
}

const DEMO_EMAIL_STORAGE_KEY = 'campora_demo_emails';

export function getDemoEmails(): DemoEmailEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DEMO_EMAIL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearDemoEmails(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(DEMO_EMAIL_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('campora-demo-email'));
  } catch {
    // ignore storage errors
  }
}

export function recordDemoEmail(entry: DemoEmailEntry) {
  if (typeof window === 'undefined') return;
  try {
    const existing = getDemoEmails();
    const updated = [entry, ...existing].slice(0, 30);
    localStorage.setItem(DEMO_EMAIL_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('campora-demo-email', { detail: entry }));
  } catch {
    // ignore storage quota errors
  }
}

export async function dispatchAppNotification(
  firestore: Firestore,
  universityId: string,
  payload: Omit<AppNotification, 'id' | 'read' | 'createdAt'>,
  options?: { emailTo?: string; emailSubject?: string; emailBody?: string; pushTitle?: string }
) {
  try {
    await addDoc(collection(firestore, `universities/${universityId}/notifications`), {
      ...payload,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Failed to persist in-app notification:', error);
  }

  if (options?.emailTo && options?.emailSubject) {
    const emailBody = options.emailBody || payload.message;
    try {
      const res = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: options.emailTo,
          subject: options.emailSubject,
          text: emailBody,
        }),
      });
      const data = await res.json().catch(() => null);
      recordDemoEmail({
        id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        to: options.emailTo,
        from: data?.preview?.from || 'Campora OS <noreply@camporaos.edu>',
        subject: options.emailSubject,
        body: emailBody,
        mode: data?.emailConfigured ? 'live' : 'demo',
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to trigger email notification endpoint:', error);
      recordDemoEmail({
        id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        to: options.emailTo,
        from: 'Campora OS <noreply@camporaos.edu>',
        subject: options.emailSubject,
        body: emailBody,
        mode: 'demo',
        createdAt: new Date().toISOString(),
      });
    }
  }

  if (typeof window !== 'undefined' && options?.pushTitle) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(options.pushTitle, { body: payload.message });
        return;
      } catch (error) {
        console.error('Browser push notification dispatch failed:', error);
      }
    }
    window.dispatchEvent(
      new CustomEvent('campora-demo-push', {
        detail: { title: options.pushTitle, body: payload.message },
      })
    );
  }
}

export async function requestBrowserPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch (error) {
    console.error('Failed to request push notification permission:', error);
    return 'denied';
  }
}
