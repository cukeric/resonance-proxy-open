"use client";

import { useCallback } from "react";
import { usePolling } from "@/hooks/use-polling";
import { PageHeader } from "@/components/layout/page-header";
import { BatchList } from "@/components/features/batch-list";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface Batch {
  id: string;
  domain: string | null;
  windowStart: string;
  windowEnd: string;
  status: string;
  decisionCount: number;
  pendingCount: number;
  criticalCount: number;
}

interface BatchesResponse {
  data: Batch[];
}

async function fetchBatches(): Promise<Batch[]> {
  const res = await fetch("/api/batches");
  if (!res.ok) throw new Error("Failed to fetch batches");
  const json = (await res.json()) as BatchesResponse;
  return json.data;
}

export default function BatchesPage() {
  const fetchFn = useCallback(fetchBatches, []);
  const { data, loading, refresh } = usePolling(fetchFn, {
    intervalMs: 30_000,
  });

  const pendingCount = data?.filter((b) => b.pendingCount > 0).length ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Batches"
        description={
          pendingCount > 0
            ? `${pendingCount} batch${pendingCount !== 1 ? "es" : ""} awaiting review.`
            : "Clustered agent decision windows for human review."
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            className="gap-2"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      <BatchList batches={data} loading={loading} />
    </div>
  );
}
