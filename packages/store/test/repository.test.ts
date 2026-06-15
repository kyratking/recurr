import "fake-indexeddb/auto";
import { describe, test, expect } from "bun:test";
import { SubTrackerDB } from "../src/db";
import { SubscriptionRepository } from "../src/repository";
import type { NewSubscription, RepoDeps } from "../src/types";

/** An increasing clock so updatedAt strictly advances; ids are sequential. */
function fakeDeps(): RepoDeps {
  let t = Date.UTC(2024, 0, 1, 0, 0, 0);
  let n = 0;
  return {
    now: () => new Date((t += 1000)).toISOString(),
    genId: () => `id-${++n}`,
  };
}

function makeRepo(deps?: Partial<RepoDeps>) {
  const db = new SubTrackerDB(`repo-${crypto.randomUUID()}`);
  return new SubscriptionRepository(db, deps);
}

const sample: NewSubscription = {
  name: "Netflix",
  cost: 15.49,
  currency: "USD",
  intervalUnit: "month",
  intervalCount: 1,
  anchorDate: "2024-01-31",
  category: "Streaming",
};

describe("SubscriptionRepository.create / get", () => {
  test("creates a record with id, defaults, seeded cost history, and equal timestamps", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);

    expect(created.id).toBe("id-1");
    expect(created.status).toBe("active");
    expect(created.reminderConfig).toEqual({ enabled: false, daysBefore: 3 });
    expect(created.costHistory).toEqual([
      { cost: 15.49, currency: "USD", effectiveFrom: "2024-01-31" },
    ]);
    expect(created.createdAt).toBe(created.updatedAt);
  });

  test("round-trips through get()", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const fetched = await repo.get(created.id);
    expect(fetched).toEqual(created);
  });

  test("get() returns undefined for an unknown id", async () => {
    const repo = makeRepo(fakeDeps());
    expect(await repo.get("nope")).toBeUndefined();
  });

  test("honours a provided status and reminderConfig", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create({
      ...sample,
      status: "trial",
      trialEndDate: "2024-02-14",
      reminderConfig: { enabled: true, daysBefore: 7 },
    });
    expect(created.status).toBe("trial");
    expect(created.trialEndDate).toBe("2024-02-14");
    expect(created.reminderConfig).toEqual({ enabled: true, daysBefore: 7 });
  });

  test("rejects an empty name", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.create({ ...sample, name: "  " })).rejects.toThrow(/name/);
  });

  test("rejects a negative cost", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.create({ ...sample, cost: -1 })).rejects.toThrow(/cost/);
  });

  test("rejects an empty currency", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.create({ ...sample, currency: "" })).rejects.toThrow(/currency/);
  });

  test("rejects an invalid billing cycle (delegates to core)", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(
      repo.create({ ...sample, anchorDate: "2024-13-40" }),
    ).rejects.toThrow(/anchorDate/);
  });

  test("create() rejects an invalid status string", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(
      repo.create({ ...sample, status: "deleted" as never }),
    ).rejects.toThrow(/invalid status/);
  });
});

describe("SubscriptionRepository.list / update", () => {
  test("list() returns all stored subscriptions", async () => {
    const repo = makeRepo(fakeDeps());
    await repo.create(sample);
    await repo.create({ ...sample, name: "Spotify" });
    const all = await repo.list();
    expect(all).toHaveLength(2);
    expect(all.map((s) => s.name).sort()).toEqual(["Netflix", "Spotify"]);
  });

  test("update() merges a patch and advances updatedAt", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const updated = await repo.update(created.id, { name: "Netflix Premium" });

    expect(updated.name).toBe("Netflix Premium");
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.updatedAt > created.updatedAt).toBe(true);
    expect(updated.costHistory).toEqual(created.costHistory);
  });

  test("update() appends a cost-history entry when the price changes", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const updated = await repo.update(created.id, { cost: 17.99 });

    expect(updated.cost).toBe(17.99);
    expect(updated.costHistory).toHaveLength(2);
    expect(updated.costHistory[0]).toEqual({
      cost: 15.49,
      currency: "USD",
      effectiveFrom: "2024-01-31",
    });
    expect(updated.costHistory[1]?.cost).toBe(17.99);
    expect(updated.costHistory[1]?.effectiveFrom).toBe("2024-01-01");
  });

  test("update() appends a cost-history entry when the currency changes", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const updated = await repo.update(created.id, { currency: "EUR" });
    expect(updated.costHistory).toHaveLength(2);
    expect(updated.costHistory[1]).toMatchObject({ cost: 15.49, currency: "EUR" });
  });

  test("update() persists the change (visible via get)", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    await repo.update(created.id, { notes: "shared with family" });
    const fetched = await repo.get(created.id);
    expect(fetched?.notes).toBe("shared with family");
  });

  test("update() rejects an unknown id", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.update("nope", { name: "X" })).rejects.toThrow(/not found/);
  });

  test("update() re-validates: rejects an invalid anchorDate", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    await expect(
      repo.update(created.id, { anchorDate: "2024-02-30" }),
    ).rejects.toThrow(/anchorDate/);
  });

  test("update() rejects an invalid status string", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    await expect(
      repo.update(created.id, { status: "deleted" as never }),
    ).rejects.toThrow(/invalid status/);
  });
});

describe("SubscriptionRepository.setStatus / remove", () => {
  test("setStatus() changes status and advances updatedAt", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    const paused = await repo.setStatus(created.id, "paused");
    expect(paused.status).toBe("paused");
    expect(paused.updatedAt > created.updatedAt).toBe(true);
  });

  test("remove() deletes a subscription", async () => {
    const repo = makeRepo(fakeDeps());
    const created = await repo.create(sample);
    await repo.remove(created.id);
    expect(await repo.get(created.id)).toBeUndefined();
    expect(await repo.list()).toHaveLength(0);
  });

  test("remove() of an unknown id is a no-op (does not throw)", async () => {
    const repo = makeRepo(fakeDeps());
    await expect(repo.remove("nope")).resolves.toBeUndefined();
  });
});
