// Optional platform capabilities when hosted as a Claude artifact. Every one may be null.
/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { claude?: { use(name: string): Promise<any> } }
}

const cache = new Map<string, Promise<any>>()

export function use(name: string): Promise<any> {
  if (!window.claude?.use) return Promise.resolve(null)
  if (!cache.has(name)) {
    const p = Promise.race([
      window.claude.use(name).catch(() => null),
      new Promise((r) => setTimeout(() => r(null), 15_000)),
    ])
    cache.set(name, p)
  }
  return cache.get(name)!
}

export const inArtifact = () => !!window.claude?.use
