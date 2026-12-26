"use client";

import { useEffect, useState } from "react";
import type { Job } from "@/lib/store";

export function useJobs(includeClosed = false) {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const all: Job[] = [];
      let total = 0;
      do {
        const response = await fetch("/api/jobs?limit=100&offset=" + all.length + (includeClosed ? "&status=all" : ""), { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load jobs.");
        const page = await response.json() as { jobs: Job[]; total: number };
        all.push(...page.jobs);
        total = page.total;
        if (!page.jobs.length) break;
      } while (all.length < total);
      setJobs(all);
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setError("Unable to load jobs. Please try again later.");
    });
    return () => controller.abort();
  }, [includeClosed]);
  return { jobs, error };
}
