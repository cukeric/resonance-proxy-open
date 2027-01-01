import { describe, it } from 'vitest'

describe('Batches API Integration', () => {
  it.todo('GET /api/batches returns paginated list with decision counts')
  it.todo('GET /api/batches/:id returns batch with decisions')
  it.todo('POST /api/batches/:id/review-all approves all pending')
  it.todo('POST /api/batches/:id/review-all rejects all pending')
  it.todo('POST /api/batches/:id/review-all skips already resolved')
  it.todo('unauthenticated request returns 401')
})
