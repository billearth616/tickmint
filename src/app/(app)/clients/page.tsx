import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Client } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { DeleteClientButton } from "@/components/clients/delete-client-button";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data: clients, error } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Client[]>();

  if (error) {
    return <p className="text-destructive">Failed to load clients: {error.message}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Clients</h1>
        <ClientFormDialog trigger={<Button>+ New Client</Button>} />
      </div>

      {clients.length === 0 ? (
        <p className="text-muted-foreground">No clients yet. Add your first client to get started.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Default Rate</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <Link href={`/projects?client=${c.id}`} className="font-medium hover:underline">
                    {c.name}
                  </Link>
                </TableCell>
                <TableCell>{c.company ?? "—"}</TableCell>
                <TableCell>{c.email}</TableCell>
                <TableCell>${c.default_rate.toFixed(2)}/hr</TableCell>
                <TableCell className="flex justify-end gap-2">
                  <ClientFormDialog client={c} trigger={<Button variant="ghost" size="sm">Edit</Button>} />
                  <DeleteClientButton id={c.id} name={c.name} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
