/**
 * Minimal MCP Streamable HTTP client for the simulator.
 *
 * Sends raw JSON-RPC messages to the proxy's POST /mcp endpoint.
 * Does NOT use the MCP SDK — native fetch only.
 *
 * Protocol:
 *   1. POST /mcp with initialize request → get Mcp-Session-Id from response header
 *   2. POST /mcp with Mcp-Session-Id header for subsequent tool/call requests
 *   3. Responses may be JSON or SSE (text/event-stream) — both are handled
 */

export interface McpClientConfig {
  proxyUrl: string;
  agentKey: string;
  agentName: string;
}

export interface ToolCallResult {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
}

export class McpClient {
  private sessionId: string | null = null;
  private requestId = 0;

  constructor(private readonly config: McpClientConfig) {}

  get isConnected(): boolean {
    return this.sessionId !== null;
  }

  /**
   * Establish an MCP session by sending the initialize handshake.
   * Retries with exponential backoff if the proxy is unreachable.
   */
  async connect(maxRetries = 5): Promise<void> {
    let attempt = 0;
    while (attempt < maxRetries) {
      try {
        const res = await fetch(`${this.config.proxyUrl}/mcp`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream',
            'X-Agent-Key': this.config.agentKey,
          },
          body: JSON.stringify({
            jsonrpc: '2.0',
            method: 'initialize',
            params: {
              protocolVersion: '2024-11-05',
              capabilities: {},
              clientInfo: { name: this.config.agentName, version: '1.0' },
            },
            id: ++this.requestId,
          }),
        });

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`HTTP ${res.status}: ${body}`);
        }

        const sessionId = res.headers.get('mcp-session-id');
        if (!sessionId) {
          throw new Error('No Mcp-Session-Id in response headers');
        }
        this.sessionId = sessionId;

        // Send initialized notification (required by MCP protocol)
        await this._notify('notifications/initialized');
        return;
      } catch (err) {
        attempt++;
        if (attempt >= maxRetries) throw err;
        const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1), 15000);
        process.stderr.write(
          `[${this.config.agentName}] Proxy not reachable — retrying in ${backoffMs / 1000}s (attempt ${attempt}/${maxRetries})\n`,
        );
        await sleep(backoffMs);
      }
    }
  }

  /**
   * Call an MCP tool via the proxy and return the result.
   * Returns null if the session is not established.
   */
  async callTool(
    toolName: string,
    args: Record<string, unknown>,
  ): Promise<ToolCallResult | null> {
    if (!this.sessionId) return null;

    const res = await fetch(`${this.config.proxyUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'X-Agent-Key': this.config.agentKey,
        'Mcp-Session-Id': this.sessionId,
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        params: { name: toolName, arguments: args },
        id: ++this.requestId,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Tool call HTTP ${res.status}: ${body}`);
    }

    const contentType = res.headers.get('content-type') ?? '';

    if (contentType.includes('text/event-stream')) {
      return this._parseSSEResponse(res);
    }

    const json = await res.json() as {
      result?: { content?: Array<{ type: string; text: string }>; isError?: boolean };
      error?: { message: string };
    };

    if (json.error) {
      return { content: [{ type: 'text', text: json.error.message }], isError: true };
    }
    const result = json.result;
    if (!result) return { content: [] };
    return { content: result.content ?? [], isError: result.isError };
  }

  /** Send a one-way JSON-RPC notification (no response expected) */
  private async _notify(method: string): Promise<void> {
    if (!this.sessionId) return;
    await fetch(`${this.config.proxyUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Agent-Key': this.config.agentKey,
        'Mcp-Session-Id': this.sessionId,
      },
      body: JSON.stringify({ jsonrpc: '2.0', method }),
    }).catch(() => {
      // notifications are fire-and-forget
    });
  }

  /** Parse an SSE stream and extract the JSON-RPC result from the last data event */
  private async _parseSSEResponse(res: Response): Promise<ToolCallResult> {
    const text = await res.text();
    // SSE format: "data: <json>\n\n" — find the last data line with a result
    const lines = text.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (line?.startsWith('data: ')) {
        try {
          const json = JSON.parse(line.slice(6)) as {
            result?: { content?: Array<{ type: string; text: string }>; isError?: boolean };
            error?: { message: string };
          };
          if (json.error) {
            return { content: [{ type: 'text', text: json.error.message }], isError: true };
          }
          if (json.result) return json.result as ToolCallResult;
        } catch {
          // skip malformed lines
        }
      }
    }
    return { content: [{ type: 'text', text: 'No result in SSE stream' }], isError: true };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
