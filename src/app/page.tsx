import Link from "next/link";
import { Clock, Users, FileText, TicketCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: Users,
    title: "Clients & projects",
    description: "Keep every client, project, and billing rate organized in one place.",
  },
  {
    icon: Clock,
    title: "Effortless time logging",
    description: "Log billable hours in seconds and see exactly what's unbilled.",
  },
  {
    icon: FileText,
    title: "Invoices in one click",
    description: "Turn unbilled time into a polished, downloadable invoice instantly.",
  },
];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,var(--primary)_0%,transparent_60%)] opacity-[0.08]"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 font-semibold">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <TicketCheck className="size-4" />
          </div>
          Tickmint
        </div>
        <nav className="flex items-center gap-2">
          <Button variant="ghost" nativeButton={false} render={<Link href="/login" />}>
            Log in
          </Button>
          <Button nativeButton={false} render={<Link href="/register" />}>
            Get started
          </Button>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Time tracking and invoicing,
            <br />
            <span className="text-primary">without the busywork</span>
          </h1>
          <p className="mx-auto max-w-xl text-lg text-muted-foreground">
            Tickmint keeps your clients, billable hours, and invoices in one clean place — so
            billing takes minutes, not a whole afternoon.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" nativeButton={false} render={<Link href="/register" />}>
            Get started free <ArrowRight />
          </Button>
          <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/login" />}>
            Log in
          </Button>
        </div>

        <div className="mt-8 grid w-full gap-4 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-5 text-left shadow-sm">
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="size-4.5" />
              </div>
              <p className="font-medium">{f.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{f.description}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-6 py-6 text-center text-xs text-muted-foreground">
        Built with Next.js &amp; Supabase.
      </footer>
    </div>
  );
}
