"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { timerStopSchema, type TimerStopInput } from "@/lib/validation/timer";
import { stopTimer } from "@/lib/actions/timer";
import type { ActiveTimerWithProject } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function StopTimerDialog({
  timer,
  elapsedSeconds,
  open,
  onOpenChange,
}: {
  timer: ActiveTimerWithProject;
  elapsedSeconds: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();

  // Pre-fill the duration from the live elapsed time, rounded up to the
  // nearest minute so a sub-minute session still logs 1 minute.
  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TimerStopInput>({
    resolver: zodResolver(timerStopSchema),
    defaultValues: {
      timerId: timer.id,
      hours: Math.floor(elapsedMinutes / 60),
      minutes: elapsedMinutes % 60,
      description: timer.description ?? "",
    },
  });

  const onSubmit = async (values: TimerStopInput) => {
    const result = await stopTimer(values);
    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Timer stopped — time logged");
    window.dispatchEvent(new Event("tickmint:timer-changed"));
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stop timer — {timer.project?.name ?? "Timer"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hours">Hours</Label>
              <Input
                id="hours"
                type="number"
                min="0"
                max="24"
                {...register("hours", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="minutes">Minutes</Label>
              <Input
                id="minutes"
                type="number"
                min="0"
                max="59"
                {...register("minutes", { valueAsNumber: true })}
              />
            </div>
          </div>
          {errors.minutes && <p className="text-sm text-destructive">{errors.minutes.message}</p>}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register("description")} />
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save time entry"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
