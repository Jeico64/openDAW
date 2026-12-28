import {beforeEach} from "vitest"

class MemoryStorage implements Storage {
    readonly #entries = new Map<string, string>()
    readonly [Symbol.toStringTag] = "Storage"

    get length(): number {return this.#entries.size}
    clear(): void {this.#entries.clear()}
    getItem(key: string): string | null {return this.#entries.get(String(key)) ?? null}
    key(index: number): string | null {return Array.from(this.#entries.keys())[index] ?? null}
    removeItem(key: string): void {this.#entries.delete(String(key))}
    setItem(key: string, value: string): void {this.#entries.set(String(key), String(value))}
}

Object.defineProperty(globalThis, "Storage", {configurable: true, value: MemoryStorage})
Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: new MemoryStorage()
})

// tests that await only resolved promises never return to the event loop, so a long file starves the worker's
// rpc with vitest and it times out ("Timeout calling onTaskUpdate"), a macrotask before each test lets it answer
beforeEach(() => new Promise<void>(resolve => setTimeout(resolve, 0)))
