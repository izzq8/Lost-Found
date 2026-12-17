import type { createClient } from "./client";

let channelCounter = 0;

type RealtimeEvent = "*" | "INSERT" | "UPDATE" | "DELETE";
type RealtimeSubscription =
  | string
  | {
      table: string;
      event?: RealtimeEvent;
      filter?: string;
    };

export interface RealtimeRefreshOptions {
  tables: RealtimeSubscription[];
  onEvent: () => void;
  debounceMs?: number;
  notificationUserId?: string;
}

export function subscribeToChanges(
  supabase: ReturnType<typeof createClient>,
  { tables, onEvent, debounceMs = 1000, notificationUserId }: RealtimeRefreshOptions,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const channelName = `rt-refresh-${++channelCounter}-${Date.now()}`;

  const debouncedCallback = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      onEvent();
    }, debounceMs);
  };

  let channel = supabase.channel(channelName);

  for (const subscription of tables) {
    const table = typeof subscription === "string" ? subscription : subscription.table;
    const event = typeof subscription === "string" ? "*" : subscription.event ?? "*";
    const filter =
      typeof subscription === "string"
        ? table === "notifications" && notificationUserId
          ? `user_id=eq.${notificationUserId}`
          : undefined
        : subscription.filter;

    channel = channel.on(
      "postgres_changes",
      {
        event,
        schema: "public",
        table,
        ...(filter ? { filter } : {}),
      },
      debouncedCallback
    );
  }

  channel.subscribe();

  return () => {
    if (timer) clearTimeout(timer);
    supabase.removeChannel(channel);
  };
}
