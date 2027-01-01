"use client";

import { useCallback } from "react";
import { usePolling } from "@/hooks/use-polling";
import { PageHeader } from "@/components/layout/page-header";
import { StatsCards } from "@/components/features/stats-cards";
import { RecentActivity } from "@/components/features/recent-activity";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface AuditEntry {
  id: string;
  eventType: string;
  actor: string;
  details: string;
  correlationId: string;
  createdAt: string;
}

interface OverviewData {
  pending: number;
  autoApprovedToday: number;
  escalatedToday: number;
  totalToday: number;
  recentActivity: AuditEntry[];
}

interface OverviewResponse {
  data: OverviewData;
}

async function fetchOverview(): Promise<OverviewData> {
  const res = await fetch("/api/overview");
  if (!res.ok) throw new Error("Failed to fetch overview");
  const json = (await res.json()) as OverviewResponse;
  return json.data;
}

export default function OverviewPage() {
  const fetchFn = useCallback(fetchOverview, []);
  const { data, loading, refresh } = usePolling(fetchFn, {
    intervalMs: 30_000,
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description="Real-time summary of agent activity and governance state."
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

      <StatsCards data={data} loading={loading} />

      <RecentActivity
        entries={data?.recentActivity ?? null}
        loading={loading}
      />
    </div>
  );
}
