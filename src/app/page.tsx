import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-4 text-center">
      <h1 className="text-4xl font-bold">Tickmint</h1>
      <p className="max-w-md text-muted-foreground">
        Track billable time across clients and projects, then turn it into an accurate invoice
        in a few clicks.
      </p>
      <div className="flex gap-3">
        <Button render={<Link href="/register">Get started</Link>} />
        <Button variant="outline" render={<Link href="/login">Log in</Link>} />
      </div>
    </div>
  );
}
