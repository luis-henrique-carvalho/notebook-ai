import { Inngest } from "inngest";

const PLACEHOLDER_EVENT_KEY = "your_inngest_event_key_here";

const rawEventKey = process.env.INNGEST_EVENT_KEY?.trim();
const hasLiveEventKey = Boolean(
  rawEventKey && rawEventKey !== PLACEHOLDER_EVENT_KEY,
);

// Create an Inngest client to send and receive events
export const inngest = new Inngest({
  id: "fastnext-app",
  eventKey: hasLiveEventKey ? rawEventKey : undefined,
  isDev:
    process.env.INNGEST_DEV === "1" ||
    (process.env.NODE_ENV === "development" && !hasLiveEventKey),
  baseUrl: process.env.INNGEST_BASE_URL?.trim() || undefined,
});
