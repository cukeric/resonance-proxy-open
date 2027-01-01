/**
 * MCP message types for tool_call interception.
 * Based on the JSON-RPC 2.0 + MCP protocol specification.
 */

/** Standard JSON-RPC 2.0 request */
export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: Record<string, unknown>;
}

/** Standard JSON-RPC 2.0 success response */
export interface JsonRpcSuccessResponse {
  jsonrpc: '2.0';
  id: number | string;
  result: unknown;
}

/** Standard JSON-RPC 2.0 error response */
export interface JsonRpcErrorResponse {
  jsonrpc: '2.0';
  id: number | string;
  error: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export type JsonRpcResponse = JsonRpcSuccessResponse | JsonRpcErrorResponse;

/** MCP tools/call request params */
export type McpToolCallParams = {
  name: string;
  arguments: Record<string, unknown>;
  [key: string]: unknown;
};

/** An intercepted MCP tools/call request */
export interface McpToolCallRequest extends JsonRpcRequest {
  method: 'tools/call';
  params: McpToolCallParams;
}

/** Proxy response for batched/escalated decisions */
export interface ProxyPendingResponse {
  status: 'pending_review' | 'escalated';
  correlationId: string;
  message: string;
}

/** Proxy response for blocked decisions */
export interface ProxyBlockedError {
  code: number;
  message: string;
  data: {
    policyRef: string;
    explanation: string;
  };
}

/**
 * Type guard: checks if a JSON-RPC request is an MCP tools/call
 */
export function isMcpToolCall(request: JsonRpcRequest): request is McpToolCallRequest {
  return (
    request.method === 'tools/call' &&
    request.params !== undefined &&
    typeof request.params === 'object' &&
    'name' in request.params &&
    'arguments' in request.params
  );
}
