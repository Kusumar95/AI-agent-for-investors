import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Weekly by default. Counties that republish more often (some post daily sale
// lists) can be moved to their own, more frequent job here.
crons.weekly(
  "weekly foreclosure sweep",
  { dayOfWeek: "monday", hourUTC: 11, minuteUTC: 0 },
  internal.ingest.weeklyCheck,
  {},
);

export default crons;
