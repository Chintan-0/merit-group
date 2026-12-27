"use client";

import { useEffect, useState } from "react";
import { CONNECTED } from "@/lib/backend";
import { type Job, useStore } from "@/lib/store";

/** Jobs from the database, or the sample jobs when no backend is set. An admin key also returns draft and closed jobs. */
export function useJobs(adminKey = "") {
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
        const response = await fetch("/api/jobs?limit=100&offset=" + all.length + (adminKey ? "&status=all" : ""), {
          signal: controller.signal,
          headers: adminKey ? { Authorization: "Bearer " + adminKey } : undefined,
        });
        if (response.status === 401) throw new Error("That access key was not accepted.");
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
  }, [adminKey]);
  return CONNECTED ? { jobs, error } : { jobs: sample?.jobs ?? null, error: "" };
}
