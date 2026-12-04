import { Suspense } from "react";
import { InboxView } from "@/components/inbox-view";

export default function PostkastPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-5 py-16 text-sm text-muted-foreground">
          Laen postkasti…
        </div>
      }
    >
      <InboxView />
    </Suspense>
  );
}
