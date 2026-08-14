import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import type { InvoiceWithClient } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DownloadInvoiceButton } from "@/components/invoices/download-invoice-button";
import { EmailInvoiceButton } from "@/components/invoices/email-invoice-button";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  issued: "default",
  paid: "secondary",
  void: "outline",
};

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: invoice, error } = await supabase
    .from("invoices")
    .select("*, client:clients(id, name, email, company)")
    .eq("id", id)
    .single<InvoiceWithClient>();

  if (error || !invoice) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <Link
        href="/invoices"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Back to invoices
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Invoice {invoice.invoice_number}</h1>
            <Badge variant={STATUS_VARIANT[invoice.status] ?? "default"} className="capitalize">
              {invoice.status}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Issued {invoice.issue_date}
            {invoice.due_date && ` · Due ${invoice.due_date}`}
          </p>
        </div>
        <div className="flex gap-2">
          <DownloadInvoiceButton invoice={invoice} />
          <EmailInvoiceButton invoiceId={invoice.id} clientEmail={invoice.client?.email ?? null} />
        </div>
      </div>

      <Card>
        <CardContent>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Bill to</p>
              <p className="mt-1 font-medium">{invoice.client?.name}</p>
              {invoice.client?.company && (
                <p className="text-sm text-muted-foreground">{invoice.client.company}</p>
              )}
              <p className="text-sm text-muted-foreground">{invoice.client?.email}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Total due
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight">
                {formatMoney(invoice.total_amount, invoice.currency)}
              </p>
            </div>
          </div>

          <Separator className="mb-4" />

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.snapshot_json.map((line) => (
                <TableRow key={line.time_entry_id}>
                  <TableCell className="text-muted-foreground">{line.date}</TableCell>
                  <TableCell className="font-medium">{line.project_name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {Math.floor(line.duration_minutes / 60)}h {line.duration_minutes % 60}m @{" "}
                    {formatMoney(line.rate, invoice.currency)}/hr
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">
                    {line.description || "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatMoney(line.line_total, invoice.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-4 flex justify-end border-t pt-4">
            <p className="text-lg font-semibold">
              Total Due: {formatMoney(invoice.total_amount, invoice.currency)}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
