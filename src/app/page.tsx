
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, Calendar, Users, CheckCircle, Sparkles, ShieldCheck, Zap, Briefcase, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';
import { BrandLogo, CamporaMark } from '@/components/brand-logo';

const features = [
  {
    icon: <Calendar className="h-8 w-8 text-primary" />,
    title: 'Event Management',
    description: 'Discover and register for campus events, workshops, and cultural fests with digital ticketing.',
  },
  {
    icon: <Users className="h-8 w-8 text-primary" />,
    title: 'Societies & Clubs',
    description: 'Explore student organizations, join clubs, and connect with like-minded peers.',
  },
  {
    icon: <Briefcase className="h-8 w-8 text-primary" />,
    title: 'Placement Hub',
    description: 'Access job listings, internships, and career resources all in one place.',
  },
    {
    icon: <BookOpen className="h-8 w-8 text-primary" />,
    title: 'Resource Center',
    description: 'Study materials, academic calendars, and important documents at your fingertips.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo size="md" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2">
                <ThemeToggle />
                <Button variant="ghost" asChild>
                <Link href="/login">Log In</Link>
                </Button>
                <Button asChild>
                <Link href="/signup">Sign Up</Link>
                </Button>
            </div>
            <div className="flex items-center gap-2 md:hidden">
                <ThemeToggle />
                <Button asChild size="sm">
                    <Link href="/login">Get Started</Link>
                </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative py-20 md:py-32 overflow-hidden flex items-center justify-center">
        <div
            aria-hidden="true"
            className="absolute inset-0 grid grid-cols-2 -space-x-52 opacity-40 dark:opacity-20"
          >
            <div className="blur-[106px] h-56 bg-gradient-to-br from-primary to-purple-400 dark:from-blue-700"></div>
            <div className="blur-[106px] h-32 bg-gradient-to-r from-cyan-400 to-sky-300 dark:to-indigo-600"></div>
        </div>
          <div className="container mx-auto relative text-center px-4 md:px-6 max-w-5xl">
            <div className="mb-8 flex justify-center">
                <div
                    className="relative inline-flex items-center gap-2 justify-center rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-lg transition-colors"
                >
                    <Sparkles className="h-5 w-5 text-yellow-400" />
                    <span>Your complete campus companion</span>
                </div>
            </div>
            <h1 className="text-4xl font-headline font-bold sm:text-5xl md:text-6xl lg:text-7xl tracking-tight leading-tight">
              Your Central Hub for <br className="hidden md:block" /> <span className="text-primary">Campus Life</span>
            </h1>
            <p className="mt-6 max-w-3xl mx-auto text-lg text-muted-foreground md:text-xl leading-relaxed">
              Connecting students, societies, and opportunities. Everything you need to thrive at university, all in one place.
            </p>
            <div className="mt-10 flex justify-center gap-x-6 gap-y-4">
              <Button size="lg" asChild className="rounded-full px-8 h-12">
                <Link href="/signup">
                  Get Started <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
            
            <div className="mt-16 flex flex-wrap justify-center items-center gap-x-6 gap-y-4 text-muted-foreground">
                <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-transparent px-5 py-2 transition-all hover:border-primary/50">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <span className="font-medium text-sm">Secure & Private</span>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-transparent px-5 py-2 transition-all hover:border-primary/50">
                    <Zap className="h-5 w-5 text-primary" />
                    <span className="font-medium text-sm">Instant Access</span>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-transparent px-5 py-2 transition-all hover:border-primary/50">
                    <Users className="h-5 w-5 text-primary" />
                    <span className="font-medium text-sm">Campus Community</span>
                </div>
            </div>
          </div>
        </section>

        <section id="features" className="py-20 md:py-28 bg-card flex justify-center">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-headline font-bold sm:text-4xl">Why Campora OS?</h2>
              <p className="mt-4 max-w-2xl mx-auto text-muted-foreground md:text-xl">
                We provide the tools to streamline your university experience, from academics to social life.
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 max-w-7xl mx-auto">
              {features.map((feature, i) => (
                <Card key={i} className="flex flex-col items-center p-8 text-center shadow-lg hover:shadow-primary/10 transition-all hover:-translate-y-1 h-full border-border/50">
                    <div className="p-4 bg-primary/10 rounded-full mb-6 shrink-0 group-hover:bg-primary/20 transition-colors">
                        {feature.icon}
                    </div>
                    <CardTitle className="text-xl mb-4 font-headline">{feature.title}</CardTitle>
                    <CardContent className="p-0 flex-grow">
                        <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
                    </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 md:py-28 flex justify-center">
            <div className="container mx-auto grid md:grid-cols-2 gap-12 items-center px-4 md:px-6 max-w-6xl">
                <div className="space-y-6">
                    <h2 className="text-3xl font-headline font-bold sm:text-4xl leading-tight">Built for students, <br/>by students</h2>
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        Campora OS streamlines your college experience with features designed to keep you connected, informed, and ahead.
                    </p>
                     <ul className="mt-8 space-y-5">
                        <li className="flex items-start gap-3">
                            <CheckCircle className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold text-lg">Digital event tickets with QR codes</h3>
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                             <CheckCircle className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold text-lg">Personalized dashboard for your activities</h3>
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                             <CheckCircle className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold text-lg">Real-time notifications and updates</h3>
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                             <CheckCircle className="h-6 w-6 text-primary mt-1 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold text-lg">Connect with campus community</h3>
                            </div>
                        </li>
                     </ul>
                </div>
                <div className="relative h-[400px] rounded-2xl flex items-center justify-center bg-card shadow-2xl p-8 border border-border/50 group overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-purple-500/5 group-hover:opacity-100 transition-opacity" />
                    <div className="text-center relative z-10">
                        <div className="inline-flex p-3 bg-primary/10 rounded-3xl mb-5 transition-transform group-hover:scale-105 duration-500 border border-primary/20">
                            <CamporaMark size="xl" />
                        </div>
                        <div className="flex justify-center">
                          <BrandLogo size="lg" />
                        </div>
                        <p className="text-muted-foreground mt-2.5 text-sm">Your university operating system, reimagined.</p>
                        <div className="mt-8 flex justify-center gap-2">
                            {[1,2,3,4,5].map(i => (
                                <div key={i} className="h-1.5 w-1.5 rounded-full bg-primary/30" />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
      </main>

      <footer className="bg-card border-t py-10 flex justify-center">
        <div className="container mx-auto px-4 md:px-6 max-w-7xl space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                <BrandLogo size="md" />
                <nav className="flex flex-wrap justify-center gap-x-10 gap-y-4 text-sm font-medium text-muted-foreground">
                    <Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
                    <Link href="/terms" className="hover:text-primary transition-colors">Terms of Service</Link>
                    <Link href="/faq" className="hover:text-primary transition-colors">FAQ</Link>
                </nav>
            </div>
            <div className="border-t border-border/50 pt-6 text-center">
                <p className="text-muted-foreground text-sm">&copy; {new Date().getFullYear()} Campora OS. All rights reserved.</p>
            </div>
        </div>
      </footer>
    </div>
  );
}
