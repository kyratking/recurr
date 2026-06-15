"use client";
import { use } from "react";
import { useRouter } from "next/navigation";
import { useSubscription } from "@/data/hooks";
import { SubscriptionForm } from "@/components/subscription-form";

export default function EditSubscriptionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const sub = useSubscription(id);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit subscription</h1>
      {sub === undefined ? (
        <p className="text-[var(--color-muted)]">Loading…</p>
      ) : (
        <SubscriptionForm
          initial={sub}
          onSaved={() => router.push("/subscriptions")}
        />
      )}
    </div>
  );
}
