import { describe, it } from 'vitest'

describe('Decisions API Integration', () => {
  it.todo('GET /api/decisions returns paginated list')
  it.todo('GET /api/decisions?status=PENDING filters correctly')
  it.todo('GET /api/decisions/:id returns full detail with reviews')
  it.todo('GET /api/decisions/:id returns 404 for unknown ID')
  it.todo('POST /api/decisions/:id/review with APPROVED updates status')
  it.todo('POST /api/decisions/:id/review with REJECTED updates status')
  it.todo('POST /api/decisions/:id/review on resolved decision returns 409')
  it.todo('POST /api/decisions/:id/review with invalid body returns 400')
  it.todo('unauthenticated request returns 401')
})
