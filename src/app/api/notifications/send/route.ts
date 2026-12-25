import { NextRequest, NextResponse } from 'next/server';
import { sendServerEmail } from '@/lib/server/email';

export async function POST(req: NextRequest) {
  try {
    const { to, subject, html, text } = await req.json();

    if (!to || !subject || (!html && !text)) {
      return NextResponse.json({ error: 'Missing required email fields.' }, { status: 400 });
    }

    const result = await sendServerEmail({ to, subject, html, text });

    if (!result.emailConfigured) {
      return NextResponse.json({
        delivered: false,
        mode: 'temporary',
        emailConfigured: false,
        preview: { from: result.from, to, subject },
        message: 'External email delivery is not configured yet. Saved in Demo Email Outbox.',
      });
    }

    if (!result.delivered) {
      return NextResponse.json(
        {
          delivered: false,
          emailConfigured: true,
          provider: result.provider,
          error: result.error || 'Email delivery failed.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      delivered: true,
      emailConfigured: true,
      provider: result.provider,
      id: result.id,
    });
  } catch (error: any) {
    console.error('Notification email dispatch failed:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to send notification email.' },
      { status: 500 }
    );
  }
}
