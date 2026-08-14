import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Client, TimeEntryWithProject } from "@/lib/types";
import { InvoiceGeneratorForm } from "@/components/invoices/invoice-generator-form";
import { PageHeader } from "@/components/layout/page-header";

export default async function NewInvoicePage() {
  const supabase = await createClient();

  const { data: unbilledEntries, error } = await supabase
    .from("time_entries")
    .select("*, project:projects(id, name, billing_rate, client:clients(id, name))")
    .eq("is_billed", false)
    .order("date")
    .returns<TimeEntryWithProject[]>();

  if (error) {
    return <p className="text-destructive">Failed to load unbilled time: {error.message}</p>;
  }

  const clientIds = Array.from(
    new Set(unbilledEntries.map((e) => e.project?.client?.id).filter((id): id is string => !!id))
  );

  let clients: Client[] = [];
  if (clientIds.length > 0) {
    const { data, error: clientsError } = await supabase
      .from("clients")
      .select("*")
      .in("id", clientIds)
      .order("name")
      .returns<Client[]>();
    if (clientsError) {
      return <p className="text-destructive">Failed to load clients: {clientsError.message}</p>;
    }
    clients = data;
  }

  return (
    <div>
      <Link
        href="/invoices"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Back to invoices
      </Link>
      <PageHeader title="New Invoice" description="Pick a client and the unbilled time to include." />
      <InvoiceGeneratorForm clients={clients} unbilledEntries={unbilledEntries} />
    </div>
  );
}
