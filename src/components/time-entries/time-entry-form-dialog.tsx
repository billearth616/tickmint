"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { timeEntrySchema, type TimeEntryInput } from "@/lib/validation/time-entries";
import { createTimeEntryRecord, updateTimeEntryRecord } from "@/lib/actions/time-entries";
import type { ProjectWithClient, TimeEntry } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function TimeEntryFormDialog({
  projects,
  entry,
  trigger,
}: {
  projects: Pick<ProjectWithClient, "id" | "name" | "client">[];
  entry?: TimeEntry;
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TimeEntryInput>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: entry
      ? {
          project_id: entry.project_id,
          date: entry.date,
          hours: Math.floor(entry.duration_minutes / 60),
          minutes: entry.duration_minutes % 60,
          description: entry.description ?? "",
        }
      : { project_id: "", date: todayISO(), hours: 1, minutes: 0, description: "" },
  });

  const onSubmit = async (values: TimeEntryInput) => {
    const payload = {
      project_id: values.project_id,
      date: values.date,
      duration_minutes: values.hours * 60 + values.minutes,
      description: values.description,
    };

    const result = entry
      ? await updateTimeEntryRecord(entry.id, payload)
      : await createTimeEntryRecord(payload);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success(entry ? "Time entry updated" : "Time entry logged");
    setOpen(false);
    reset();
    router.refresh();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{entry ? "Edit time entry" : "Log time"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Project</Label>
            <Controller
              name="project_id"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a project">
                      {(value: string) => {
                        const p = projects.find((pr) => pr.id === value);
                        if (!p) return value;
                        return p.client?.name ? `${p.client.name} — ${p.name}` : p.name;
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.client?.name ? `${p.client.name} — ${p.name}` : p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.project_id && (
              <p className="text-sm text-destructive">{errors.project_id.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" {...register("date")} />
            {errors.date && <p className="text-sm text-destructive">{errors.date.message}</p>}
          </div>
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
            {isSubmitting ? "Saving..." : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
