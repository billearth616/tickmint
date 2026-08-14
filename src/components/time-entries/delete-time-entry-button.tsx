"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteTimeEntryRecord } from "@/lib/actions/time-entries";
import { Button } from "@/components/ui/button";

export function DeleteTimeEntryButton({ id }: { id: string }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const onDelete = async () => {
    if (!window.confirm("Delete this time entry?")) return;
    setPending(true);
    const result = await deleteTimeEntryRecord(id);
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Time entry deleted");
    router.refresh();
  };

  return (
    <Button variant="ghost" size="sm" onClick={onDelete} disabled={pending}>
      Delete
    </Button>
  );
}
