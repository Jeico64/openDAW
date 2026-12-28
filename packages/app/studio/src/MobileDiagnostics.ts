import {BufferUnderrunDetector, EngineFacade} from "@opendaw/studio-core"
import {MobileMode} from "@/MobileMode"

export const installMobileDiagnostics = (context: AudioContext, engine: EngineFacade,
                                         underruns?: BufferUnderrunDetector): void => {
    if (new URLSearchParams(location.search).get("diag") !== "1") {return}

    const panel = document.createElement("section")
    panel.setAttribute("aria-label", "Diagnóstico móvil")
    Object.assign(panel.style, {
        position: "fixed", right: "8px", bottom: "8px", zIndex: "2147483647",
        width: "min(360px, calc(100vw - 16px))", maxHeight: "55vh", overflow: "auto",
        padding: "10px", color: "#f4f4f4", background: "rgba(12, 16, 20, .96)",
        border: "1px solid #6b747b", borderRadius: "8px", font: "12px/1.45 monospace",
        boxShadow: "0 2px 12px rgba(0,0,0,.4)"
    })
    const header = document.createElement("header")
    Object.assign(header.style, {display: "flex", justifyContent: "space-between", gap: "8px"})
    const title = document.createElement("strong")
    title.textContent = "Diagnóstico openDAW"
    const close = document.createElement("button")
    close.type = "button"
    close.textContent = "Cerrar"
    close.setAttribute("aria-label", "Cerrar diagnóstico")
    header.append(title, close)

    const list = document.createElement("dl")
    Object.assign(list.style, {display: "grid", gridTemplateColumns: "1fr auto", gap: "3px 8px", margin: "8px 0"})
    const values = new Map<string, HTMLElement>()
    const addRow = (key: string, label: string): void => {
        const term = document.createElement("dt")
        term.textContent = label
        const value = document.createElement("dd")
        value.textContent = "—"
        value.style.margin = "0"
        values.set(key, value)
        list.append(term, value)
    }
    addRow("isolated", "Aislado entre orígenes")
    addRow("sab", "SharedArrayBuffer")
    addRow("deviceMemory", "Memoria del dispositivo")
    addRow("cores", "Núcleos lógicos")
    addRow("storage", "Almacenamiento usado / cuota")
    addRow("sampleRate", "Audio sampleRate")
    addRow("baseLatency", "Audio baseLatency")
    addRow("audioState", "Estado AudioContext")
    addRow("heap", "Heap usado (Solo JS)")
    addRow("wasm", "Memoria WASM WCLAP")
    addRow("underruns", "Underruns")

    const mode = document.createElement("button")
    mode.type = "button"
    mode.style.width = "100%"
    panel.append(header, list, mode)
    document.body.append(panel)

    let closed = false
    let memoryRequest = false
    const set = (key: string, value: string): void => {
        const target = values.get(key)
        if (target !== undefined) {target.textContent = value}
    }
    const update = async (): Promise<void> => {
        const navigatorWithMemory = navigator as Navigator & {deviceMemory?: number}
        const memory = performance as Performance & {memory?: {usedJSHeapSize: number}}
        set("isolated", String(self.crossOriginIsolated))
        set("sab", typeof SharedArrayBuffer)
        set("deviceMemory", navigatorWithMemory.deviceMemory === undefined
            ? "oculto" : `${navigatorWithMemory.deviceMemory} GB`)
        set("cores", String(navigator.hardwareConcurrency ?? "—"))
        set("sampleRate", `${context.sampleRate} Hz`)
        set("baseLatency", isFinite(context.baseLatency) ? `${(context.baseLatency * 1000).toFixed(1)} ms` : "no disponible")
        set("audioState", context.state)
        set("heap", memory.memory === undefined ? "no disponible"
            : `${(memory.memory.usedJSHeapSize / 1_048_576).toFixed(1)} MB`)
        set("underruns", underruns === undefined ? "no disponible" : String(underruns.underrunEvents))
        try {
            const estimate = await navigator.storage?.estimate()
            set("storage", estimate?.usage === undefined || estimate.quota === undefined
                ? "no disponible"
                : `${(estimate.usage / 1_048_576).toFixed(1)} / ${(estimate.quota / 1_048_576).toFixed(1)} MB`)
        } catch (error) {
            console.warn("No se pudo consultar la cuota de almacenamiento", error)
            set("storage", "error")
        }
        if (!memoryRequest) {
            memoryRequest = true
            try {
                set("wasm", `${(await engine.queryWclapMemoryBytes() / 1_048_576).toFixed(1)} MB`)
            } catch (error) {
                console.warn("No se pudo consultar la memoria WASM", error)
                set("wasm", "error")
            } finally {
                memoryRequest = false
            }
        }
        mode.textContent = `Modo: ${MobileMode.isLight() ? "Ligero" : "Estudio"} — cambiar`
    }
    const interval = window.setInterval(() => {if (!closed) {void update()}}, 1_000)
    close.addEventListener("click", () => {
        closed = true
        window.clearInterval(interval)
        panel.remove()
    }, {once: true})
    mode.addEventListener("click", () => {
        MobileMode.setLight(!MobileMode.isLight())
        void update()
    })
    void update()
}
