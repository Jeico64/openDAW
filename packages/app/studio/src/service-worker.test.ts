import {readFileSync} from "node:fs"
import {resolve} from "node:path"
import {describe, expect, it, vi} from "vitest"

const workerSource = readFileSync(resolve(__dirname, "../public/sw.js"), "utf8")
const headersSource = readFileSync(resolve(__dirname, "../public/_headers"), "utf8")

const runWorker = (response: Response) => {
    type FetchEvent = {request: Request, respondWith(promise: Promise<Response>): void}
    const listeners = new Map<string, (event: FetchEvent) => void>()
    const cache = {put: vi.fn()}
    const self = {
        location: {origin: "https://studio.example"},
        addEventListener: (type: string, listener: (event: FetchEvent) => void) => listeners.set(type, listener),
        skipWaiting: vi.fn(),
        clients: {claim: vi.fn()}
    }
    const caches = {
        match: vi.fn().mockResolvedValue(undefined),
        open: vi.fn().mockResolvedValue(cache),
        keys: vi.fn().mockResolvedValue([]),
        delete: vi.fn()
    }
    const fetchResource = vi.fn().mockResolvedValue(response)
    new Function("self", "caches", "fetch", workerSource)(self, caches, fetchResource)
    let responsePromise: Promise<Response> | undefined
    const event: FetchEvent = {
        request: new Request("https://studio.example/app.js"),
        respondWith: promise => {responsePromise = promise}
    }
    listeners.get("fetch")?.(event)
    if (responsePromise === undefined) {throw new Error("The worker did not handle the static request")}
    return {responsePromise, fetchResource}
}

describe("Cloudflare isolation responses", () => {
    it("declares the isolation headers for Pages", () => {
        expect(headersSource).toContain("Cross-Origin-Opener-Policy: same-origin")
        expect(headersSource).toContain("Cross-Origin-Embedder-Policy: credentialless")
        expect(headersSource).toContain("Cross-Origin-Resource-Policy: same-origin")
    })

    it("re-injects the isolation headers on a normal response", async () => {
        const {responsePromise} = runWorker(new Response("asset"))
        const response = await responsePromise
        expect(response.headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin")
        expect(response.headers.get("Cross-Origin-Embedder-Policy")).toBe("credentialless")
        expect(response.headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin")
    })

    it("returns an opaque response unchanged instead of constructing an invalid Response", async () => {
        const opaque = {status: 0, type: "opaque", headers: new Headers(), body: null}
        const {responsePromise} = runWorker(opaque as Response)
        await expect(responsePromise).resolves.toBe(opaque)
    })
})
