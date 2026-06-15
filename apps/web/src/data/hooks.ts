"use client";
import { useLiveQuery } from "dexie-react-hooks";
import type { Subscription } from "@subtracker/store";
import { getDb } from "./db";

/** Live list of all subscriptions; undefined until the first query resolves. */
export function useSubscriptions(): Subscription[] | undefined {
  return useLiveQuery(() => getDb().subscriptions.toArray());
}

/** Live single subscription by id; undefined while loading or if absent. */
export function useSubscription(id: string): Subscription | undefined {
  return useLiveQuery(() => getDb().subscriptions.get(id), [id]);
}
