import { describe, it } from 'vitest'

describe('Concurrent Review Handling', () => {
  it.todo('first reviewer approves → decision status updated, version incremented')
  it.todo('second reviewer on same decision with stale version → optimistic lock error (409)')
  it.todo('second reviewer retries with fresh version → succeeds if status allows')
  it.todo('bulk approve skips already-resolved decisions')
})
