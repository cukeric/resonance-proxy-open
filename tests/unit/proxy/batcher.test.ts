import { describe, it } from 'vitest'

describe('Batcher', () => {
  it.todo('creates new batch when none exists for current window')
  it.todo('assigns decision to existing open batch')
  it.todo('closes batch when window expires')
  it.todo('creates new batch immediately after closing previous')
  it.todo('groups decisions by domain within batch')
  it.todo('batch window is configurable (default 60 min)')
  it.todo('handles clock edge cases (decision arrives at exact window boundary)')
})
