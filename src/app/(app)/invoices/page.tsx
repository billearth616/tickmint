import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import type { InvoiceWithClient } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  issued: "default",
  paid: "secondary",
  void: "outline",
};

export default async function InvoicesPage() {
  const supabase = await createClient();
  const { data: invoices, error } = await supabase
    .from("invoices")
    .select("*, client:clients(id, name, email, company)")
    .order("issue_date", { ascending: false })
    .returns<InvoiceWithClient[]>();

  if (error) {
    return <p className="text-destructive">Failed to load invoices: {error.message}</p>;
  }

  const newInvoiceButton = (
    <Button nativeButton={false} render={<Link href="/invoices/new" />}>
      <Plus /> New Invoice
    </Button>
  );

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Generated from your unbilled time, rates frozen at the moment of issue."
        action={newInvoiceButton}
      />

      {invoices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices yet"
          description="Once you've logged billable time, generate your first invoice from it."
          action={newInvoiceButton}
        />
      ) : (
        <Card className="py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.invoice_number}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.client?.name ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.issue_date}</TableCell>
                    <TableCell className="font-medium">
                      {formatMoney(inv.total_amount, inv.currency)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[inv.status] ?? "default"} className="capitalize">
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={`/invoices/${inv.id}`}>View</Link>}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
