import Link from "next/link";
import { TicketCheck } from "lucide-react";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,var(--primary)_0%,transparent_60%)] opacity-[0.08]"
      />
      <Link href="/" className="mb-6 flex items-center gap-2 font-semibold">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <TicketCheck className="size-4.5" />
        </div>
        Tickmint
      </Link>
      {children}
    </div>
  );
}
