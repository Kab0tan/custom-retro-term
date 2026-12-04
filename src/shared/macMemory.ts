/**
 * macOS "memory used", as Activity Monitor computes it: App Memory + Wired Memory + Compressed.
 *
 * Node's os.freemem() on macOS only counts free (and speculative) pages, so totalmem - freemem also counts the file
 * cache and inactive pages as used, and the MEM bar sat at 95-100% on any Mac that had been up for a while, even with
 * no memory pressure. The file cache is handed back the moment an app needs it, so it isn't "used".
 *
 * From `vm_stat`:
 * - App Memory = anonymous pages - purgeable pages (process memory that isn't backed by a file and can't be discarded)
 * - Wired      = "Pages wired down" (kernel and locked memory)
 * - Compressed = "Pages occupied by compressor" (the RAM the compressed pages take, not their uncompressed size)
 *
 * Returns undefined when the output can't be read, so the caller can fall back to totalmem - freemem.
 */
export function parseVmStatUsedBytes(out: string): number | undefined {
  const pageSize = Number(/page size of (\d+) bytes/.exec(out)?.[1])
  const pages = (label: string): number | undefined => {
    const m = new RegExp(`^${label}:\\s+(\\d+)\\.?\\s*$`, 'm').exec(out)
    return m ? Number(m[1]) : undefined
  }
  const anonymous = pages('Anonymous pages')
  const purgeable = pages('Pages purgeable') ?? 0
  const wired = pages('Pages wired down')
  const compressed = pages('Pages occupied by compressor') ?? 0
  if (!pageSize || anonymous === undefined || wired === undefined) return undefined
  return (Math.max(0, anonymous - purgeable) + wired + compressed) * pageSize
}
