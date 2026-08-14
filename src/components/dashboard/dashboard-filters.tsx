"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { Client, ProjectWithClient } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DashboardFilters({
  clients,
  projects,
}: {
  clients: Client[];
  projects: ProjectWithClient[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const client = searchParams.get("client") ?? "all";
  const project = searchParams.get("project") ?? "all";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";

  const update = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") params.delete(key);
    else params.set(key, value);
    if (key === "client") params.delete("project");
    router.push(`/dashboard?${params.toString()}`);
  };

  const visibleProjects = client === "all" ? projects : projects.filter((p) => p.client_id === client);

  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="space-y-2">
        <Label>Client</Label>
        <Select value={client} onValueChange={(v) => update("client", v)}>
          <SelectTrigger className="w-40">
            <SelectValue>
              {(value: string) =>
                value === "all" ? "All clients" : clients.find((c) => c.id === value)?.name
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Project</Label>
        <Select value={project} onValueChange={(v) => update("project", v)}>
          <SelectTrigger className="w-40">
            <SelectValue>
              {(value: string) =>
                value === "all" ? "All projects" : visibleProjects.find((p) => p.id === value)?.name
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {visibleProjects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="from">From</Label>
        <Input id="from" type="date" value={from} onChange={(e) => update("from", e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="to">To</Label>
        <Input id="to" type="date" value={to} onChange={(e) => update("to", e.target.value)} />
      </div>
      {(client !== "all" || project !== "all" || from || to) && (
        <Button variant="ghost" onClick={() => router.push("/dashboard")}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
