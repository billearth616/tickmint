"use client";

import dynamic from "next/dynamic";
import type { InvoiceWithClient } from "@/lib/types";
import { InvoicePdfDocument } from "./invoice-pdf-document";
import { Button } from "@/components/ui/button";

// PDFDownloadLink touches browser-only APIs (Blob, URL.createObjectURL), so
// it must never run during server rendering.
const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((mod) => mod.PDFDownloadLink),
  { ssr: false, loading: () => <Button disabled>Preparing PDF...</Button> }
);

export function DownloadInvoiceButton({ invoice }: { invoice: InvoiceWithClient }) {
  return (
    <PDFDownloadLink
      document={<InvoicePdfDocument invoice={invoice} />}
      fileName={`${invoice.invoice_number}.pdf`}
    >
      {({ loading }: { loading: boolean }) => (
        <Button disabled={loading}>{loading ? "Preparing PDF..." : "Download PDF"}</Button>
      )}
    </PDFDownloadLink>
  );
}
