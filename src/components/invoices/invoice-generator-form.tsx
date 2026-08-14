"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { generateInvoice } from "@/lib/actions/invoices";
import type { Client, TimeEntryWithProject } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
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

function lineTotal(entry: TimeEntryWithProject) {
  const rate = entry.project?.billing_rate ?? 0;
  return (entry.duration_minutes / 60) * rate;
}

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

  const total = clientEntries
    .filter((e) => selectedIds.has(e.id))
    .reduce((sum, e) => sum + lineTotal(e), 0);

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
    return <p className="text-muted-foreground">No unbilled time entries to invoice yet.</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Client</Label>
            <Select value={clientId} onValueChange={handleClientChange}>
              <SelectTrigger className="w-full">
                <SelectValue />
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
        <p className="text-muted-foreground">No unbilled time entries for this client.</p>
      ) : (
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
                  <input
                    type="checkbox"
                    checked={selectedIds.has(e.id)}
                    onChange={() => toggleEntry(e.id)}
                  />
                </TableCell>
                <TableCell>{e.date}</TableCell>
                <TableCell>{e.project?.name}</TableCell>
                <TableCell>
                  {Math.floor(e.duration_minutes / 60)}h {e.duration_minutes % 60}m
                </TableCell>
                <TableCell className="max-w-xs truncate">{e.description ?? "—"}</TableCell>
                <TableCell className="text-right">${lineTotal(e).toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className="flex items-center justify-between border-t pt-4">
        <p className="text-lg font-semibold">Total Due: ${total.toFixed(2)}</p>
        <Button onClick={onGenerate} disabled={submitting || selectedIds.size === 0}>
          {submitting ? "Generating..." : "Generate & View Invoice"}
        </Button>
      </div>
    </div>
  );
}
