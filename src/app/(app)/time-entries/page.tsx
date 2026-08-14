import { Clock, Plus, Play, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { ProjectWithClient, TimeEntryWithProject } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TimeEntryFormDialog } from "@/components/time-entries/time-entry-form-dialog";
import { DeleteTimeEntryButton } from "@/components/time-entries/delete-time-entry-button";
import { StartTimerDialog } from "@/components/timer/start-timer-dialog";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export default async function TimeEntriesPage() {
  const supabase = await createClient();

  const [{ data: projects, error: projectsError }, { data: entries, error: entriesError }] =
    await Promise.all([
      supabase
        .from("projects")
        .select("id, name, client:clients(id, name)")
        .eq("status", "active")
        .order("name")
        .returns<Pick<ProjectWithClient, "id" | "name" | "client">[]>(),
      supabase
        .from("time_entries")
        .select("*, project:projects(id, name, billing_rate, client:clients(id, name))")
        .order("date", { ascending: false })
        .returns<TimeEntryWithProject[]>(),
    ]);

  if (projectsError || entriesError) {
    return (
      <p className="text-destructive">
        Failed to load time entries: {(projectsError ?? entriesError)?.message}
      </p>
    );
  }

  const logTimeButton = (
    <TimeEntryFormDialog
      projects={projects}
      trigger={
        <Button disabled={projects.length === 0}>
          <Plus /> Log Time
        </Button>
      }
    />
  );

  const headerActions = (
    <div className="flex gap-2">
      <StartTimerDialog
        projects={projects}
        trigger={
          <Button variant="outline" disabled={projects.length === 0}>
            <Play /> Start Timer
          </Button>
        }
      />
      {logTimeButton}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Time Entries"
        description="Every billable hour, ready to roll into an invoice."
        action={headerActions}
      />

      {projects.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="Add an active project first"
          description="Time entries need a project to log against."
        />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No time entries yet"
          description="Log your first block of billable time to start building an invoice."
          action={logTimeButton}
        />
      ) : (
        <Card className="py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="text-muted-foreground">{e.date}</TableCell>
                    <TableCell>{e.project?.client?.name ?? "—"}</TableCell>
                    <TableCell className="font-medium">{e.project?.name ?? "—"}</TableCell>
                    <TableCell>{formatDuration(e.duration_minutes)}</TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {e.description || "—"}
                    </TableCell>
                    <TableCell>
                      {e.is_billed ? (
                        <Badge variant="secondary" className="gap-1">
                          <CheckCircle2 className="size-3" /> Billed
                        </Badge>
                      ) : (
                        <Badge className="gap-1">Unbilled</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!e.is_billed && (
                        <div className="flex justify-end gap-1">
                          <TimeEntryFormDialog
                            projects={projects}
                            entry={e}
                            trigger={
                              <Button variant="ghost" size="sm">
                                Edit
                              </Button>
                            }
                          />
                          <DeleteTimeEntryButton id={e.id} />
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
