import {describe, expect, it, vi} from "vitest"
import {OfflineWorkerController} from "./OfflineWorkerController"

describe("OfflineWorkerController", () => {
    it("allows only one worker lease at a time", async () => {
        const releaseFirst = await OfflineWorkerController.acquire()
        let secondAcquired = false
        const secondLease = OfflineWorkerController.acquire().then(release => {
            secondAcquired = true
            return release
        })
        await Promise.resolve()
        expect(secondAcquired).toBe(false)
        releaseFirst()
        const releaseSecond = await secondLease
        expect(secondAcquired).toBe(true)
        releaseSecond()
    })

    it("terminates the worker when a render times out", async () => {
        const terminate = vi.fn()
        const release = vi.fn()
        const controller = new OfflineWorkerController({terminate}, release, 10)
        await expect(controller.run(new Promise<never>(() => {}))).rejects.toThrow("exceeded 10 ms")
        expect(terminate).toHaveBeenCalledOnce()
        expect(release).toHaveBeenCalledOnce()
    })

    it("terminates the worker when a render is cancelled", async () => {
        const terminate = vi.fn()
        const release = vi.fn()
        const controller = new OfflineWorkerController({terminate}, release, 1000)
        const abortController = new AbortController()
        const rendering = controller.run(new Promise<never>(() => {}), abortController.signal)
        abortController.abort()
        await expect(rendering).rejects.toBeDefined()
        expect(terminate).toHaveBeenCalledOnce()
        expect(release).toHaveBeenCalledOnce()
    })
})
