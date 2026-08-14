"use client";

import { useEffect, useState } from "react";
import { Square } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ActiveTimerWithProject } from "@/lib/types";
import { StopTimerDialog } from "@/components/timer/stop-timer-dialog";

function formatElapsed(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

// Live "timer running" pill for the app header. Reads the active timer from
// the database (so it survives refreshes and other devices) and ticks the
// elapsed time locally. Re-fetches whenever any component dispatches a
// "tickmint:timer-changed" event (start/stop).
export function TimerPill() {
  const [timer, setTimer] = useState<ActiveTimerWithProject | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [stopOpen, setStopOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    const load = async () => {
      const { data } = await supabase
        .from("active_timers")
        .select("*, project:projects(id, name)")
        .returns<ActiveTimerWithProject>()
        .maybeSingle();
      if (!cancelled) setTimer(data ?? null);
    };

    void load();
    const onTimerChanged = () => void load();
    window.addEventListener("tickmint:timer-changed", onTimerChanged);
    return () => {
      cancelled = true;
      window.removeEventListener("tickmint:timer-changed", onTimerChanged);
    };
  }, []);

  useEffect(() => {
    if (!timer) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  if (!timer) return null;

  const elapsedSeconds = Math.max(0, Math.floor((now - Date.parse(timer.started_at)) / 1000));

  return (
    <>
      <div className="flex items-center gap-2 rounded-full border bg-primary/10 py-1 pl-3 pr-1 text-primary">
        <span className="relative flex size-2" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-primary" />
        </span>
        <span className="max-w-28 truncate text-xs font-medium sm:max-w-40">
          {timer.project?.name ?? "Timer"}
        </span>
        <span className="font-mono text-xs tabular-nums">{formatElapsed(elapsedSeconds)}</span>
        <button
          type="button"
          aria-label="Stop timer"
          onClick={() => setStopOpen(true)}
          className="rounded-full bg-primary p-1.5 text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Square className="size-3.5" fill="currentColor" aria-hidden />
        </button>
      </div>
      <StopTimerDialog
        timer={timer}
        elapsedSeconds={elapsedSeconds}
        open={stopOpen}
        onOpenChange={setStopOpen}
      />
    </>
  );
}
