"use server";

import { createClient } from "@/lib/supabase/server";
import type { Invoice } from "@/lib/types";

type ActionResult<T> = { data?: T; error?: string };

export async function generateInvoice(input: {
  client_id: string;
  entry_ids: string[];
  invoice_number: string;
  due_date?: string;
}): Promise<ActionResult<Invoice>> {
  if (input.entry_ids.length === 0) {
    return { error: "Select at least one time entry to invoice" };
  }
  if (!input.invoice_number.trim()) {
    return { error: "Invoice number is required" };
  }

  const supabase = await createClient();

  // Single Postgres function call — the insert (invoice) and update
  // (time_entries.is_billed) happen in one DB transaction (see
  // supabase/schema.sql: generate_invoice), so this can never leave entries
  // marked billed without a matching invoice (resolves TD1).
  const { data, error } = await supabase
    .rpc("generate_invoice", {
      p_client_id: input.client_id,
      p_entry_ids: input.entry_ids,
      p_invoice_number: input.invoice_number.trim(),
      p_due_date: input.due_date || null,
    })
    .single<Invoice>();

  if (error) return { error: error.message };
  return { data };
}
