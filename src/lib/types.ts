export type Client = {
  id: string;
  user_id: string;
  name: string;
  email: string;
  company: string | null;
  default_rate: number;
  created_at: string;
};

export type Project = {
  id: string;
  user_id: string;
  client_id: string;
  name: string;
  billing_rate: number;
  status: "active" | "archived";
  created_at: string;
};

export type ProjectWithClient = Project & { client: Pick<Client, "id" | "name"> | null };

export type TimeEntry = {
  id: string;
  user_id: string;
  project_id: string;
  invoice_id: string | null;
  date: string;
  duration_minutes: number;
  description: string | null;
  is_billed: boolean;
  created_at: string;
};

export type TimeEntryWithProject = TimeEntry & {
  project: (Pick<Project, "id" | "name" | "billing_rate"> & {
    client: Pick<Client, "id" | "name"> | null;
  }) | null;
};

export type InvoiceLineItem = {
  time_entry_id: string;
  project_id: string;
  project_name: string;
  date: string;
  duration_minutes: number;
  description: string | null;
  rate: number;
  line_total: number;
};

export type Invoice = {
  id: string;
  user_id: string;
  client_id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string | null;
  status: "issued" | "paid" | "void";
  total_amount: number;
  snapshot_json: InvoiceLineItem[];
  created_at: string;
};

export type InvoiceWithClient = Invoice & { client: Pick<Client, "id" | "name" | "email" | "company"> | null };
