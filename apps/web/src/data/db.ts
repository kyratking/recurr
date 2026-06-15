"use client";
import { SubTrackerDB, SubscriptionRepository } from "@subtracker/store";

let _db: SubTrackerDB | undefined;
let _repo: SubscriptionRepository | undefined;

/** The singleton IndexedDB instance. Only call in the browser (client components). */
export function getDb(): SubTrackerDB {
  if (typeof window === "undefined") {
    throw new Error("getDb() must only be called in the browser");
  }
  if (!_db) {
    _db = new SubTrackerDB("recurr");
  }
  return _db;
}

/** The singleton repository over the local store. Browser-only. */
export function getRepo(): SubscriptionRepository {
  if (!_repo) {
    _repo = new SubscriptionRepository(getDb());
  }
  return _repo;
}
