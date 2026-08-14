"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Play } from "lucide-react";
import { startTimer } from "@/lib/actions/timer";
import { Button } from "@/components/ui/button";

// One-click timer start from the projects table.
export function StartTimerButton({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const router = useRouter();

  const onStart = async () => {
    const result = await startTimer(projectId, "");
    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(`Timer started on ${projectName}`);
    window.dispatchEvent(new Event("tickmint:timer-changed"));
    router.refresh();
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={`Start timer on ${projectName}`}
      onClick={onStart}
    >
      <Play />
    </Button>
  );
}
