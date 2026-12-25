import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrandLogo } from '@/components/brand-logo';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b bg-card/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <Link href="/">
            <BrandLogo size="md" />
          </Link>
          <Button variant="ghost" asChild>
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex-1 container mx-auto max-w-3xl px-4 py-10">
        <Card className="border">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary mb-2">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Campus Data Protection</span>
            </div>
            <CardTitle className="text-3xl font-headline">Privacy Policy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 text-sm text-muted-foreground leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">1. Information We Collect</h2>
              <p>
                Campora OS stores your university profile details (name, institutional email, department, student ID, and campus role) along with your event registrations, club applications, placement applications, and support requests.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">2. Role-Based Access &amp; PII Isolation</h2>
              <p>
                Personal identifiers and application records are protected by Firestore security rules. Only you and authorized campus staff (such as administrators, faculty, or placement officers for relevant applications) can view protected records.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">3. Demo Mode Services</h2>
              <p>
                When external payment (Stripe) or email (Resend) keys are paused, simulated ticket receipts and email previews remain local to your browser session and Firestore testing database with zero external charges.
              </p>
            </section>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
