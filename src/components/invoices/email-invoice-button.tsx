"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { sendInvoiceEmail } from "@/lib/actions/invoices";
import { Button } from "@/components/ui/button";

export function EmailInvoiceButton({
  invoiceId,
  clientEmail,
}: {
  invoiceId: string;
  clientEmail: string | null;
}) {
  const [sending, setSending] = useState(false);

  const onSend = async () => {
    setSending(true);
    const result = await sendInvoiceEmail(invoiceId);
    setSending(false);

    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success(`Invoice emailed to ${clientEmail}`);
  };

  return (
    <Button
      variant="outline"
      onClick={onSend}
      disabled={sending || !clientEmail}
      title={clientEmail ? undefined : "This client has no email address on file"}
    >
      <Mail /> {sending ? "Sending..." : "Email to client"}
    </Button>
  );
}
