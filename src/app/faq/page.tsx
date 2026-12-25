import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { BrandLogo } from '@/components/brand-logo';
import { ArrowLeft, HelpCircle } from 'lucide-react';

const faqs = [
  {
    q: 'How do I sign in to Campora OS?',
    a: 'You can sign in using Google, Email & Password, Phone OTP, or your configured institutional College SSO from the Login page.',
  },
  {
    q: 'How do digital event tickets and QR check-ins work?',
    a: 'Once registered for a published event, your Event Pass generates a unique QR code. Event organizers scan or verify your ticket code at the venue.',
  },
  {
    q: 'How does Demo Checkout work when Stripe keys are paused?',
    a: 'Paid events automatically open a Temporary Demo Ticket Checkout modal so you can test the full payment confirmation and QR pass flow without any real card charges.',
  },
  {
    q: 'Where can I preview simulated email notifications?',
    a: 'Open the Notification Bell in the top header bar and click "Demo Email Outbox" to view all triggered event confirmations, reminders, and campus updates.',
  },
  {
    q: 'How are campus roles such as Faculty or Society Head assigned?',
    a: 'New accounts default to Student. An Admin or SuperAdmin can update any member’s role and department inside the User Management console.',
  },
];

export default function FaqPage() {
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
              <HelpCircle className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Help &amp; Guides</span>
            </div>
            <CardTitle className="text-3xl font-headline">Frequently Asked Questions</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((item, idx) => (
                <AccordionItem key={idx} value={`faq-${idx}`}>
                  <AccordionTrigger className="text-left font-medium">{item.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
