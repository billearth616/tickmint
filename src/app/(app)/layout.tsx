import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <SidebarProvider>
      <AppSidebar userEmail={user.email ?? ""} />
      <SidebarInset>
        <SiteHeader userEmail={user.email ?? ""} />
        {/* SidebarInset already renders a <main>, so this is a div — nesting
            two <main> landmarks is invalid HTML and confuses screen readers.
            pb-24 keeps content clear of the mobile bottom tabs. */}
        <div className="flex-1 p-4 pb-24 md:p-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </div>
      </SidebarInset>
      <MobileBottomNav />
      <Toaster />
    </SidebarProvider>
  );
}
