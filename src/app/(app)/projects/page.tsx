import { FolderKanban, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import type { Client, ProjectWithClient } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import { DeleteProjectButton } from "@/components/projects/delete-project-button";
import { StartTimerButton } from "@/components/timer/start-timer-button";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const { client: clientFilter } = await searchParams;
  const supabase = await createClient();

  const [{ data: clients, error: clientsError }, projectsQuery] = await Promise.all([
    supabase.from("clients").select("id, name").order("name").returns<Pick<Client, "id" | "name">[]>(),
    (async () => {
      let query = supabase
        .from("projects")
        .select("*, client:clients(id, name, currency)")
        .order("created_at", { ascending: false });
      if (clientFilter) query = query.eq("client_id", clientFilter);
      return query.returns<ProjectWithClient[]>();
    })(),
  ]);

  const { data: projects, error: projectsError } = projectsQuery;

  if (clientsError || projectsError) {
    return <p className="text-destructive">Failed to load projects: {(clientsError ?? projectsError)?.message}</p>;
  }

  const filteredClientName = clientFilter
    ? clients.find((c) => c.id === clientFilter)?.name
    : undefined;

  const newProjectButton = (
    <ProjectFormDialog
      clients={clients}
      defaultClientId={clientFilter}
      trigger={
        <Button disabled={clients.length === 0}>
          <Plus /> New Project
        </Button>
      }
    />
  );

  return (
    <div>
      <PageHeader
        title={filteredClientName ? `Projects — ${filteredClientName}` : "Projects"}
        description="Each project bills against one client at its own hourly rate."
        action={newProjectButton}
      />

      {clients.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Add a client first"
          description="Projects belong to a client, so create one before setting up projects."
        />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to start logging billable time against it."
          action={newProjectButton}
        />
      ) : (
        <Card className="py-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.client?.name ?? "—"}</TableCell>
                    <TableCell>
                      {formatMoney(p.billing_rate, p.client?.currency ?? "USD")}/hr
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.status === "active" ? "default" : "secondary"} className="capitalize">
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {p.status === "active" && (
                          <StartTimerButton projectId={p.id} projectName={p.name} />
                        )}
                        <ProjectFormDialog
                          clients={clients}
                          project={p}
                          trigger={
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                          }
                        />
                        <DeleteProjectButton id={p.id} name={p.name} />
                      </div>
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
