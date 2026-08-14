"use server";

import { createClient } from "@/lib/supabase/server";
import { timerStopSchema, type TimerStopInput } from "@/lib/validation/timer";

type ActionResult<T> = { data?: T; error?: string };

export async function startTimer(
  projectId: string,
  description: string
): Promise<ActionResult<{ id: string }>> {
  if (!projectId) return { error: "Project is required" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("active_timers")
    .insert({ user_id: user.id, project_id: projectId, description: description || null })
    .select("id")
    .single();

  if (error) {
    // unique(user_id) → a timer is already running.
    if (error.code === "23505") {
      return { error: "A timer is already running. Stop it before starting a new one." };
    }
    return { error: error.message };
  }

  return { data };
}

export async function stopTimer(input: TimerStopInput): Promise<ActionResult<null>> {
  const parsed = timerStopSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("stop_timer", {
    p_timer_id: parsed.data.timerId,
    p_duration_minutes: parsed.data.hours * 60 + parsed.data.minutes,
    p_description: parsed.data.description || null,
  });

  if (error) return { error: error.message };
  return { data: null };
}
