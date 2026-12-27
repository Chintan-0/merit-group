"use client";

import { useEffect, useState } from "react";
import { CONNECTED } from "@/lib/backend";
import { type Job, useStore } from "@/lib/store";

/** Jobs from the database, or the sample jobs when no backend is set. */
export function useJobs() {
  const sample = useStore();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!CONNECTED) return;
    const controller = new AbortController();
    async function load() {
      setError("");
      const all: Job[] = [];
      let total = 0;
      do {
        const response = await fetch("/api/jobs?limit=100&offset=" + all.length, { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load jobs. Please try again later.");
        const page = await response.json() as { jobs: Job[]; total: number };
        all.push(...page.jobs);
        total = page.total;
        if (!page.jobs.length) break;
      } while (all.length < total);
      setJobs(all);
    }
    void load().catch((err) => {
      if (controller.signal.aborted) return;
      setJobs(null);
      setError(err instanceof Error ? err.message : "Unable to load jobs. Please try again later.");
    });
    return () => controller.abort();
  }, []);
  return CONNECTED ? { jobs, error } : { jobs: sample?.jobs ?? null, error: "" };
}
