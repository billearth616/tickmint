import { Clock, DollarSign, Receipt, BarChart3 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Client, ProjectWithClient, TimeEntryWithProject } from "@/lib/types";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { DashboardCharts, type ChartDatum } from "@/components/dashboard/dashboard-charts";
import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/layout/empty-state";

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
  const unbilledAmount = entries
    .filter((e) => !e.is_billed)
    .reduce((sum, e) => sum + (e.duration_minutes / 60) * (e.project?.billing_rate ?? 0), 0);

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
      <PageHeader title="Dashboard" description="Your hours and earnings, at a glance." />
      <DashboardFilters clients={clients} projects={projects} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Hours" value={`${totalHours.toFixed(1)}h`} icon={Clock} />
        <StatCard
          label="Total Earnings"
          value={`$${totalEarnings.toFixed(2)}`}
          icon={DollarSign}
          accent
        />
        <StatCard label="Unbilled" value={`$${unbilledAmount.toFixed(2)}`} icon={Receipt} />
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Nothing to show yet"
          description="No time entries match these filters. Log some time or widen the date range."
        />
      ) : (
        <DashboardCharts earningsByClient={earningsByClient} hoursByProject={hoursByProject} />
      )}
    </div>
  );
}
