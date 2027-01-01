import type { Request, Response } from 'express';
import { APP_NAME, APP_VERSION } from '@resonance-proxy/shared';

export function healthHandler(_req: Request, res: Response): void {
  res.status(200).json({
    status: 'ok',
    service: APP_NAME,
    version: APP_VERSION,
    timestamp: new Date().toISOString(),
  });
}
