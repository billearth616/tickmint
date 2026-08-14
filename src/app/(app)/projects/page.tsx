import { createClient } from "@/lib/supabase/server";
import type { Client, ProjectWithClient } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import { DeleteProjectButton } from "@/components/projects/delete-project-button";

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
        .select("*, client:clients(id, name)")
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          Projects{filteredClientName ? ` — ${filteredClientName}` : ""}
        </h1>
        <ProjectFormDialog
          clients={clients}
          defaultClientId={clientFilter}
          trigger={<Button disabled={clients.length === 0}>+ New Project</Button>}
        />
      </div>

      {clients.length === 0 ? (
        <p className="text-muted-foreground">Add a client first before creating projects.</p>
      ) : projects.length === 0 ? (
        <p className="text-muted-foreground">No projects yet.</p>
      ) : (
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
                <TableCell>{p.client?.name ?? "—"}</TableCell>
                <TableCell>${p.billing_rate.toFixed(2)}/hr</TableCell>
                <TableCell>
                  <Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status}</Badge>
                </TableCell>
                <TableCell className="flex justify-end gap-2">
                  <ProjectFormDialog
                    clients={clients}
                    project={p}
                    trigger={<Button variant="ghost" size="sm">Edit</Button>}
                  />
                  <DeleteProjectButton id={p.id} name={p.name} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
