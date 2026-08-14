"use server";

import { createClient } from "@/lib/supabase/server";
import { projectSchema, type ProjectInput } from "@/lib/validation/projects";
import type { Project } from "@/lib/types";

type ActionResult<T> = { data?: T; error?: string };

export async function createProjectRecord(input: ProjectInput): Promise<ActionResult<Project>> {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("projects")
    .insert({ ...parsed.data, user_id: user.id })
    .select()
    .single();

  if (error) return { error: error.message };
  return { data };
}

export async function updateProjectRecord(
  id: string,
  input: ProjectInput
): Promise<ActionResult<Project>> {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .update(parsed.data)
    .eq("id", id)
    .select()
    .single();

  if (error) return { error: error.message };
  return { data };
}

export async function deleteProjectRecord(id: string): Promise<ActionResult<null>> {
  const supabase = await createClient();
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) return { error: error.message };
  return { data: null };
}
