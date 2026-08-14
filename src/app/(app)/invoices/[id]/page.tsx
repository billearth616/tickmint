import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { InvoiceWithClient } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DownloadInvoiceButton } from "@/components/invoices/download-invoice-button";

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Invoice {invoice.invoice_number}</h1>
          <p className="text-muted-foreground">{invoice.client?.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={invoice.status === "paid" ? "default" : "secondary"}>{invoice.status}</Badge>
          <DownloadInvoiceButton invoice={invoice} />
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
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
                  <TableCell>{line.date}</TableCell>
                  <TableCell>{line.project_name}</TableCell>
                  <TableCell>
                    {Math.floor(line.duration_minutes / 60)}h {line.duration_minutes % 60}m @ ${line.rate}/hr
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{line.description ?? "—"}</TableCell>
                  <TableCell className="text-right">${line.line_total.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-4 flex justify-end border-t pt-4">
            <p className="text-lg font-semibold">Total Due: ${invoice.total_amount.toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
