import "fake-indexeddb/auto";
import { describe, test, expect } from "bun:test";
import Dexie from "dexie";

describe("dexie + fake-indexeddb smoke test", () => {
  test("opens a db, writes and reads a record under Bun", async () => {
    const db = new Dexie(`smoke-${crypto.randomUUID()}`);
    db.version(1).stores({ items: "id" });
    const items = db.table<{ id: string; value: number }>("items");

    await items.add({ id: "a", value: 1 });
    const got = await items.get("a");

    expect(got).toEqual({ id: "a", value: 1 });
    db.close();
  });
});
