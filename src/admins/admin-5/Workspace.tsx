"use client";

import dynamic from "next/dynamic";

// The workspace is a separate download, so the sign-in page does not carry it. The sign-in gate
// fetches it while the sign-in is being checked; the demo preview still renders it on the server.
export const Workspace = dynamic(() => import("./MeritFlow").then((m) => m.MeritFlow));
