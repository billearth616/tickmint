import { createClient } from "@/lib/supabase/server";
import type { ProjectWithClient, TimeEntryWithProject } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TimeEntryFormDialog } from "@/components/time-entries/time-entry-form-dialog";
import { DeleteTimeEntryButton } from "@/components/time-entries/delete-time-entry-button";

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Time Entries</h1>
        <TimeEntryFormDialog
          projects={projects}
          trigger={<Button disabled={projects.length === 0}>+ Log Time</Button>}
        />
      </div>

      {projects.length === 0 ? (
        <p className="text-muted-foreground">Add an active project first before logging time.</p>
      ) : entries.length === 0 ? (
        <p className="text-muted-foreground">No time entries yet.</p>
      ) : (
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
                <TableCell>{e.date}</TableCell>
                <TableCell>{e.project?.client?.name ?? "—"}</TableCell>
                <TableCell>{e.project?.name ?? "—"}</TableCell>
                <TableCell>{formatDuration(e.duration_minutes)}</TableCell>
                <TableCell className="max-w-xs truncate">{e.description ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={e.is_billed ? "secondary" : "default"}>
                    {e.is_billed ? "Billed" : "Unbilled"}
                  </Badge>
                </TableCell>
                <TableCell className="flex justify-end gap-2">
                  {!e.is_billed && (
                    <>
                      <TimeEntryFormDialog
                        projects={projects}
                        entry={e}
                        trigger={<Button variant="ghost" size="sm">Edit</Button>}
                      />
                      <DeleteTimeEntryButton id={e.id} />
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
