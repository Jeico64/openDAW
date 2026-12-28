import {Errors} from "@opendaw/lib-std"

export class OfflineWorkerController {
    static #queue: Promise<void> = Promise.resolve()

    static async acquire(): Promise<() => void> {
        const previous = this.#queue
        let unlock!: () => void
        this.#queue = new Promise<void>(resolve => {unlock = resolve})
        await previous
        let released = false
        return () => {
            if (released) {return}
            released = true
            unlock()
        }
    }

    readonly #worker: Pick<Worker, "terminate">
    readonly #release: () => void
    readonly #timeoutMs: number

    #terminated: boolean = false

    constructor(worker: Pick<Worker, "terminate">, release: () => void, timeoutMs: number) {
        this.#worker = worker
        this.#release = release
        this.#timeoutMs = timeoutMs
    }

    terminate(): void {
        if (this.#terminated) {return}
        this.#terminated = true
        this.#worker.terminate()
        this.#release()
    }

    run<T>(operation: Promise<T>, abortSignal?: AbortSignal): Promise<T> {
        if (abortSignal?.aborted) {
            this.terminate()
            return Promise.reject(Errors.AbortError)
        }
        return new Promise<T>((resolve, reject) => {
            let settled = false
            const cleanup = (): void => {
                clearTimeout(timeout)
                abortSignal?.removeEventListener("abort", onAbort)
            }
            const settle = (): boolean => {
                if (settled) {return false}
                settled = true
                cleanup()
                return true
            }
            const onAbort = (): void => {
                this.terminate()
                if (settle()) {reject(Errors.AbortError)}
            }
            const timeout = setTimeout(() => {
                this.terminate()
                if (settle()) {reject(new Error(`Offline render exceeded ${this.#timeoutMs} ms`))}
            }, this.#timeoutMs)
            abortSignal?.addEventListener("abort", onAbort, {once: true})
            operation.then(value => {
                if (settle()) {resolve(value)}
            }, reason => {
                if (settle()) {reject(reason)}
            })
        })
    }
}
