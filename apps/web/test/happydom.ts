import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register();
await import("fake-indexeddb/auto");
