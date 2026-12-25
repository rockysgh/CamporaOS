import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { eventId, eventTitle, amount, registrationId, customerEmail } = body;

    if (!eventId || !eventTitle || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'Valid eventId, eventTitle, and positive amount are required.' }, { status: 400 });
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    const isPaused = !secretKey || secretKey.includes('your_stripe_secret_key_here');

    if (isPaused) {
      const demoSessionId = `demo_cs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      return NextResponse.json({
        mode: 'demo',
        configured: false,
        sessionId: demoSessionId,
        amountCents: Math.round(amount * 100),
        amount,
        eventId,
        eventTitle,
        registrationId: registrationId || null,
        message: 'Temporary Demo Ticket Checkout ready (no real charge).',
      });
    }

    const stripe = new Stripe(secretKey);
    const origin = req.headers.get('origin') || 'http://localhost:3000';
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: customerEmail || undefined,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: { name: `${eventTitle} — Event Ticket` },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        eventId,
        registrationId: registrationId || '',
      },
      success_url: `${origin}/events/${eventId}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/events/${eventId}?canceled=true`,
    });

    return NextResponse.json({
      mode: 'stripe',
      configured: true,
      sessionId: session.id,
      url: session.url,
    });
  } catch (error: any) {
    console.error('Checkout initialization failed:', error);
    return NextResponse.json({ error: error?.message || 'Failed to initialize checkout.' }, { status: 500 });
  }
}
