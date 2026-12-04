import { describe, expect, it } from 'vitest'
import { parseVmStatUsedBytes } from '@shared/macMemory'

// Real `vm_stat` output from an Apple silicon Mac with 24 GB (16 KB pages).
const VM_STAT = `Mach Virtual Memory Statistics: (page size of 16384 bytes)
Pages free:                                     4806.
Pages active:                                 431538.
Pages inactive:                               434773.
Pages speculative:                              2784.
Pages throttled:                                   0.
Pages wired down:                             248375.
Pages purgeable:                               12967.
"Translation faults":                     3352190806.
Pages copy-on-write:                       122599859.
Pages zero filled:                        4844755669.
Pages reactivated:                          40262186.
Pages purged:                               28902305.
File-backed pages:                            322725.
Anonymous pages:                              546370.
Pages stored in compressor:                   815522.
Pages occupied by compressor:                 405861.
Decompressions:                             24834273.
Compressions:                               41636661.
`

describe('parseVmStatUsedBytes', () => {
  it('is App Memory + Wired + Compressed, like Activity Monitor', () => {
    const app = 546370 - 12967
    expect(parseVmStatUsedBytes(VM_STAT)).toBe((app + 248375 + 405861) * 16384)
  })

  it('leaves out the file cache and free pages', () => {
    const used = parseVmStatUsedBytes(VM_STAT) ?? 0
    const total = 24 * 1024 ** 3
    // totalmem - freemem would say ~99.7% here; the real figure is ~75%.
    expect(used / total).toBeGreaterThan(0.7)
    expect(used / total).toBeLessThan(0.8)
  })

  it('uses the page size it reports (4 KB on Intel Macs)', () => {
    const intel = VM_STAT.replace('page size of 16384', 'page size of 4096')
    expect(parseVmStatUsedBytes(intel)).toBe(((546370 - 12967) + 248375 + 405861) * 4096)
  })

  it('returns undefined for output it cannot read, so the caller falls back', () => {
    expect(parseVmStatUsedBytes('')).toBeUndefined()
    expect(parseVmStatUsedBytes('Mach Virtual Memory Statistics: (page size of 16384 bytes)\nPages free: 1.\n')).toBeUndefined()
  })
})
