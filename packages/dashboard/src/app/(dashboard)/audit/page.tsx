"use client";

import { useCallback } from "react";
import { usePolling } from "@/hooks/use-polling";
import { PageHeader } from "@/components/layout/page-header";
import { AuditTable } from "@/components/features/audit-table";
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

interface AuditResponse {
  data: AuditEntry[];
}

async function fetchAudit(): Promise<AuditEntry[]> {
  const res = await fetch("/api/audit");
  if (!res.ok) throw new Error("Failed to fetch audit log");
  const json = (await res.json()) as AuditResponse;
  return json.data;
}

export default function AuditPage() {
  const fetchFn = useCallback(fetchAudit, []);
  const { data, loading, refresh } = usePolling(fetchFn, {
    intervalMs: 30_000,
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Audit Log"
        description="Immutable record of all governance events and agent decisions."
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

      <AuditTable entries={data} loading={loading} />
    </div>
  );
}
