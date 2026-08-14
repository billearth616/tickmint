"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteProjectRecord } from "@/lib/actions/projects";
import { Button } from "@/components/ui/button";

export function DeleteProjectButton({ id, name }: { id: string; name: string }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const onDelete = async () => {
    if (!window.confirm(`Delete project "${name}"? This also removes its time entries.`)) {
      return;
    }
    setPending(true);
    const result = await deleteProjectRecord(id);
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Project deleted");
    router.refresh();
  };

  return (
    <Button variant="ghost" size="sm" onClick={onDelete} disabled={pending}>
      Delete
    </Button>
  );
}
