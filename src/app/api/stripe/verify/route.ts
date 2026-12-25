import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionId, expectedAmount } = body;

    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json({ error: 'Missing checkout sessionId.' }, { status: 400 });
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    const isPaused = !secretKey || secretKey.includes('your_stripe_secret_key_here');

    if (isPaused || sessionId.startsWith('demo_cs_')) {
      return NextResponse.json({
        mode: 'demo',
        configured: false,
        paid: true,
        sessionId,
        amountPaid: typeof expectedAmount === 'number' ? expectedAmount : 0,
        message: 'Temporary Demo payment verified.',
      });
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const paid = session.payment_status === 'paid';

    return NextResponse.json({
      mode: 'stripe',
      configured: true,
      paid,
      sessionId: session.id,
      amountPaid: typeof session.amount_total === 'number' ? session.amount_total / 100 : 0,
    });
  } catch (error: any) {
    console.error('Checkout verification failed:', error);
    return NextResponse.json({ error: error?.message || 'Failed to verify payment.' }, { status: 500 });
  }
}
