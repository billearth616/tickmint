"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Eye } from "lucide-react";
import type { InvoiceWithClient } from "@/lib/types";
import { InvoicePdfDocument } from "./invoice-pdf-document";
import { DownloadInvoiceButton } from "./download-invoice-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// PDFViewer renders an iframe backed by a client-generated Blob URL, so it
// must never run during server rendering.
const PDFViewer = dynamic(() => import("@react-pdf/renderer").then((mod) => mod.PDFViewer), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      Preparing preview...
    </div>
  ),
});

export function InvoicePreviewDialog({ invoice }: { invoice: InvoiceWithClient }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline">
            <Eye /> Preview
          </Button>
        }
      />
      <DialogContent className="flex max-h-[90vh] w-full flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Invoice {invoice.invoice_number}</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border bg-muted">
          {open && (
            <PDFViewer width="100%" height="100%" showToolbar={false} style={{ border: "none" }}>
              <InvoicePdfDocument invoice={invoice} />
            </PDFViewer>
          )}
        </div>
        <div className="flex justify-end">
          <DownloadInvoiceButton invoice={invoice} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
