"use client";

import { useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { usePolling } from "@/hooks/use-polling";
import { PageHeader } from "@/components/layout/page-header";
import { BatchDetail } from "@/components/features/batch-detail";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface Review {
  id: string;
  action: string;
  note: string | null;
  createdAt: string;
  user: { name: string | null };
}

interface Decision {
  id: string;
  toolName: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  args: any;
  status: string;
  priority: string;
  risk: string;
  domain: string | null;
  explanation: string | null;
  correlationId: string;
  version: number;
  agent: { name: string; agentType: string | null };
  reviews: Review[];
}

interface BatchData {
  id: string;
  domain: string | null;
  windowStart: string;
  windowEnd: string;
  status: string;
  decisions: Decision[];
}

interface BatchResponse {
  data: BatchData;
}

export default function BatchDetailPage() {
  const { id } = useParams<{ id: string }>();

  const fetchFn = useCallback(async () => {
    const res = await fetch(`/api/batches/${id}`);
    if (!res.ok) throw new Error("Failed to fetch batch");
    const json = (await res.json()) as BatchResponse;
    return json.data;
  }, [id]);

  const { data, loading, refresh } = usePolling(fetchFn, {
    intervalMs: 30_000,
  });

  const pendingCount = data?.decisions.filter((d) => d.status === "PENDING").length ?? 0;

  return (
    <div className="space-y-8">
      {/* Back link */}
      <div>
        <Link
          href="/batches"
          className={cn(
            "inline-flex items-center gap-1.5 text-sm text-muted-foreground",
            "hover:text-foreground transition-colors duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded",
          )}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Batches
        </Link>
      </div>

      <PageHeader
        title={data?.domain ?? "Batch"}
        description={
          pendingCount > 0
            ? `${pendingCount} decision${pendingCount !== 1 ? "s" : ""} awaiting your review.`
            : loading
            ? "Loading batch decisions…"
            : "All decisions in this batch have been reviewed."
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

      <BatchDetail
        batch={data}
        loading={loading}
        onReviewed={() => void refresh()}
      />
    </div>
  );
}
