"use client";
import { nextChargeOnOrAfter } from "@subtracker/core";

export default function Home() {
  const next = nextChargeOnOrAfter(
    { anchorDate: "2024-01-31", intervalUnit: "month", intervalCount: 1 },
    "2024-03-01",
  );
  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Recurr</h1>
      <p>Next charge demo: {next}</p>
    </main>
  );
}
