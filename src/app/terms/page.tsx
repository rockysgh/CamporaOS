import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrandLogo } from '@/components/brand-logo';
import { ArrowLeft, FileText } from 'lucide-react';

export default function TermsPage() {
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
              <FileText className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Campus Platform Guidelines</span>
            </div>
            <CardTitle className="text-3xl font-headline">Terms of Service</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 text-sm text-muted-foreground leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">1. Acceptable Campus Use</h2>
              <p>
                Access to Campora OS is intended for authorized students, faculty, society leads, placement officers, and campus administrators. Accounts must accurately represent your university identity.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">2. Events, Societies &amp; Placements</h2>
              <p>
                Event tickets, club memberships, and placement applications submitted on the platform are governed by each campus organization&apos;s eligibility and attendance policies.
              </p>
            </section>
            <section className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">3. Account Administration</h2>
              <p>
                Campus administrators manage role assignments and institutional single sign-on policies. For assistance, submit a ticket via the Support Center.
              </p>
            </section>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
