"use client";
import { useRouter } from "next/navigation";
import { SubscriptionForm } from "@/components/subscription-form";

export default function NewSubscriptionPage() {
  const router = useRouter();
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Add subscription</h1>
      <SubscriptionForm onSaved={() => router.push("/subscriptions")} />
    </div>
  );
}
