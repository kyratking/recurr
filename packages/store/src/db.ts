// packages/store/src/db.ts
import Dexie, { type Table } from "dexie";
import type { Subscription } from "./types";

/** IndexedDB database for the subscription tracker (on-device source of truth). */
export class SubTrackerDB extends Dexie {
  subscriptions!: Table<Subscription, string>;

  constructor(name = "subtracker") {
    super(name);
    this.version(1).stores({
      // Primary key `id`; secondary indexes for the common filters/sorts.
      subscriptions: "id, status, category, updatedAt",
    });
  }
}
