"use client";

import { useEffect, useState } from "react";
import { CONNECTED } from "@/lib/backend";
import { type Job } from "@/lib/store";

/** Every job in the database, including drafts and closed ones. */
export function useAdminJobs() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!CONNECTED) return;
    const controller = new AbortController();
    async function load() {
      const response = await fetch("/api/admin-1/jobs/", { signal: controller.signal });
      if (!response.ok) throw new Error("Unable to load jobs");
      setJobs((await response.json() as { jobs: Job[] }).jobs);
    }
    void load().catch(() => { if (!controller.signal.aborted) setError("Unable to load jobs. Please try again later."); });
    return () => controller.abort();
  }, []);
  return { jobs, error };
}
