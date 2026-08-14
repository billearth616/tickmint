import { createClient } from "@/lib/supabase/server";
import type { Client, TimeEntryWithProject } from "@/lib/types";
import { InvoiceGeneratorForm } from "@/components/invoices/invoice-generator-form";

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
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">New Invoice</h1>
      <InvoiceGeneratorForm clients={clients} unbilledEntries={unbilledEntries} />
    </div>
  );
}
