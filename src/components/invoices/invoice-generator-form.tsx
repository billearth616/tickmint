"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import { generateInvoice } from "@/lib/actions/invoices";
import type { Client, TimeEntryWithProject } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/layout/empty-state";
import { invoiceTotal, lineTotal } from "@/lib/billing";
import { formatMoney } from "@/lib/money";

export function InvoiceGeneratorForm({
  clients,
  unbilledEntries,
}: {
  clients: Client[];
  unbilledEntries: TimeEntryWithProject[];
}) {
  const router = useRouter();
  const [clientId, setClientId] = useState<string>(clients[0]?.id ?? "");
  const [invoiceNumber, setInvoiceNumber] = useState(() => `INV-${Date.now().toString().slice(-8)}`);
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const clientEntries = useMemo(
    () => unbilledEntries.filter((e) => e.project?.client?.id === clientId),
    [unbilledEntries, clientId]
  );

  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(clientEntries.map((e) => e.id))
  );

  const handleClientChange = (id: string | null) => {
    if (!id) return;
    setClientId(id);
    setSelectedIds(new Set(unbilledEntries.filter((e) => e.project?.client?.id === id).map((e) => e.id)));
  };

  const toggleEntry = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const total = invoiceTotal(
    clientEntries
      .filter((e) => selectedIds.has(e.id))
      .map((e) => ({ durationMinutes: e.duration_minutes, billingRate: e.project?.billing_rate ?? 0 }))
  );

  // The preview uses the selected client's currency — the same currency
  // generate_invoice() will freeze onto the invoice.
  const currency = clients.find((c) => c.id === clientId)?.currency ?? "USD";

  const onGenerate = async () => {
    setSubmitting(true);
    const result = await generateInvoice({
      client_id: clientId,
      entry_ids: Array.from(selectedIds),
      invoice_number: invoiceNumber,
      due_date: dueDate || undefined,
    });
    setSubmitting(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Invoice generated");
    router.push(`/invoices/${result.data!.id}`);
  };

  if (clients.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Nothing to invoice yet"
        description="Log some unbilled time against a client's project first."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Client</Label>
            <Select value={clientId} onValueChange={handleClientChange}>
              <SelectTrigger className="w-full">
                <SelectValue>{(value: string) => clients.find((c) => c.id === value)?.name}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invoice_number">Invoice #</Label>
            <Input
              id="invoice_number"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="due_date">Due date (optional)</Label>
            <Input id="due_date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {clientEntries.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No unbilled time for this client"
          description="Log time against one of their projects, or pick a different client above."
        />
      ) : (
        <Card className="py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"></TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Line Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientEntries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(e.id)}
                        onCheckedChange={() => toggleEntry(e.id)}
                      />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{e.date}</TableCell>
                    <TableCell className="font-medium">{e.project?.name}</TableCell>
                    <TableCell>
                      {Math.floor(e.duration_minutes / 60)}h {e.duration_minutes % 60}m
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {e.description || "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatMoney(lineTotal(e.duration_minutes, e.project?.billing_rate ?? 0), currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-3">
        <p className="text-lg font-semibold">Total Due: {formatMoney(total, currency)}</p>
        <Button onClick={onGenerate} disabled={submitting || selectedIds.size === 0}>
          <FileText /> {submitting ? "Generating..." : "Generate & View Invoice"}
        </Button>
      </div>
    </div>
  );
}
