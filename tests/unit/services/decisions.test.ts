import { describe, it } from 'vitest'

describe('DecisionService', () => {
  it.todo('creates decision with all required fields')
  it.todo('lists decisions with pagination')
  it.todo('filters decisions by status')
  it.todo('filters decisions by domain')
  it.todo('returns decision with related batch and reviews')
  it.todo('records review action (approve/reject/defer)')
  it.todo('updates decision status after review')
  it.todo('sets resolvedAt timestamp when decision is resolved')
  it.todo('prevents reviewing already-resolved decisions')
  it.todo('writes audit log on review')
})
