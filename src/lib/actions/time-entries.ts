"use server";

import { createClient } from "@/lib/supabase/server";
import type { TimeEntry } from "@/lib/types";

type ActionResult<T> = { data?: T; error?: string };

type TimeEntryRecordInput = {
  project_id: string;
  date: string;
  duration_minutes: number;
  description?: string;
};

export async function createTimeEntryRecord(
  input: TimeEntryRecordInput
): Promise<ActionResult<TimeEntry>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("time_entries")
    .insert({ ...input, user_id: user.id })
    .select()
    .single();

  if (error) return { error: error.message };
  return { data };
}

export async function updateTimeEntryRecord(
  id: string,
  input: TimeEntryRecordInput
): Promise<ActionResult<TimeEntry>> {
  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("time_entries")
    .select("is_billed")
    .eq("id", id)
    .single();
  if (fetchError) return { error: fetchError.message };
  if (existing.is_billed) return { error: "Cannot edit a time entry that's already invoiced" };

  const { data, error } = await supabase
    .from("time_entries")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error) return { error: error.message };
  return { data };
}

export async function deleteTimeEntryRecord(id: string): Promise<ActionResult<null>> {
  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("time_entries")
    .select("is_billed")
    .eq("id", id)
    .single();
  if (fetchError) return { error: fetchError.message };
  if (existing.is_billed) return { error: "Cannot delete a time entry that's already invoiced" };

  const { error } = await supabase.from("time_entries").delete().eq("id", id);
  if (error) return { error: error.message };
  return { data: null };
}
