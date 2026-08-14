"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteClientRecord } from "@/lib/actions/clients";
import { Button } from "@/components/ui/button";

export function DeleteClientButton({ id, name }: { id: string; name: string }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const onDelete = async () => {
    if (!window.confirm(`Delete client "${name}"? This also removes their projects and time entries.`)) {
      return;
    }
    setPending(true);
    const result = await deleteClientRecord(id);
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Client deleted");
    router.refresh();
  };

  return (
    <Button variant="ghost" size="sm" onClick={onDelete} disabled={pending}>
      Delete
    </Button>
  );
}
