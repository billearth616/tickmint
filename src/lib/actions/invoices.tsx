"use server";

import { renderToBuffer } from "@react-pdf/renderer";
import { Resend } from "resend";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { InvoicePdfDocument } from "@/components/invoices/invoice-pdf-document";
import type { Invoice, InvoiceWithClient } from "@/lib/types";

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

export async function sendInvoiceEmail(invoiceId: string): Promise<ActionResult<null>> {
  if (!process.env.RESEND_API_KEY) {
    return { error: "Email isn't configured. Add RESEND_API_KEY to send invoices by email." };
  }

  const supabase = await createClient();

  // Re-fetch server-side rather than trusting client-supplied invoice data —
  // this also enforces RLS, so a user can only email their own invoices.
  const { data: invoice, error } = await supabase
    .from("invoices")
    .select("*, client:clients(id, name, email, company)")
    .eq("id", invoiceId)
    .single<InvoiceWithClient>();

  if (error || !invoice) {
    return { error: error?.message ?? "Invoice not found" };
  }
  if (!invoice.client?.email) {
    return { error: "This client has no email address on file" };
  }

  const pdfBuffer = await renderToBuffer(<InvoicePdfDocument invoice={invoice} />);
  const total = formatMoney(invoice.total_amount, invoice.currency);

  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error: sendError } = await resend.emails.send({
    from: "Tickmint <onboarding@resend.dev>",
    to: invoice.client.email,
    subject: `Invoice ${invoice.invoice_number} — ${total} due`,
    html: `<p>Hi ${invoice.client.name},</p><p>Please find invoice <strong>${invoice.invoice_number}</strong> attached, totaling <strong>${total}</strong>${invoice.due_date ? `, due ${invoice.due_date}` : ""}.</p><p>Thanks!</p>`,
    attachments: [{ filename: `${invoice.invoice_number}.pdf`, content: pdfBuffer }],
  });

  if (sendError) return { error: sendError.message };
  return { data: null };
}
