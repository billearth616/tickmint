import { createClient } from "@/lib/supabase/server";
import type { Client, ProjectWithClient, TimeEntryWithProject } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { DashboardCharts, type ChartDatum } from "@/components/dashboard/dashboard-charts";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string; project?: string; from?: string; to?: string }>;
}) {
  const { client, project, from, to } = await searchParams;
  const supabase = await createClient();

  const [{ data: clients, error: clientsError }, { data: projects, error: projectsError }] =
    await Promise.all([
      supabase.from("clients").select("*").order("name").returns<Client[]>(),
      supabase
        .from("projects")
        .select("*, client:clients(id, name)")
        .order("name")
        .returns<ProjectWithClient[]>(),
    ]);

  if (clientsError || projectsError) {
    return <p className="text-destructive">Failed to load dashboard: {(clientsError ?? projectsError)?.message}</p>;
  }

  let query = supabase
    .from("time_entries")
    .select("*, project:projects(id, name, billing_rate, client:clients(id, name))");

  if (project) {
    query = query.eq("project_id", project);
  } else if (client) {
    const projectIds = projects.filter((p) => p.client_id === client).map((p) => p.id);
    query = query.in("project_id", projectIds.length > 0 ? projectIds : ["00000000-0000-0000-0000-000000000000"]);
  }
  if (from) query = query.gte("date", from);
  if (to) query = query.lte("date", to);

  const { data: entries, error: entriesError } = await query.returns<TimeEntryWithProject[]>();
  if (entriesError) {
    return <p className="text-destructive">Failed to load time entries: {entriesError.message}</p>;
  }

  const totalHours = entries.reduce((sum, e) => sum + e.duration_minutes, 0) / 60;
  const totalEarnings = entries.reduce(
    (sum, e) => sum + (e.duration_minutes / 60) * (e.project?.billing_rate ?? 0),
    0
  );

  const earningsByClientMap = new Map<string, number>();
  const hoursByProjectMap = new Map<string, number>();
  for (const e of entries) {
    const clientName = e.project?.client?.name ?? "Unknown";
    const projectName = e.project?.name ?? "Unknown";
    const earnings = (e.duration_minutes / 60) * (e.project?.billing_rate ?? 0);
    earningsByClientMap.set(clientName, (earningsByClientMap.get(clientName) ?? 0) + earnings);
    hoursByProjectMap.set(projectName, (hoursByProjectMap.get(projectName) ?? 0) + e.duration_minutes / 60);
  }
  const earningsByClient: ChartDatum[] = Array.from(earningsByClientMap, ([name, value]) => ({ name, value }));
  const hoursByProject: ChartDatum[] = Array.from(hoursByProjectMap, ([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <DashboardFilters clients={clients} projects={projects} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Total Hours</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-bold">{totalHours.toFixed(1)}h</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total Earnings</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-bold">${totalEarnings.toFixed(2)}</CardContent>
        </Card>
      </div>

      {entries.length === 0 ? (
        <p className="text-muted-foreground">No time entries match these filters.</p>
      ) : (
        <DashboardCharts earningsByClient={earningsByClient} hoursByProject={hoursByProject} />
      )}
    </div>
  );
}
