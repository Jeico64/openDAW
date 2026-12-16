import "./main.sass"
import workersUrl from "@opendaw/studio-core/workers-main.js?worker&url"
import workletsUrl from "@opendaw/studio-core/processors.js?url"
import wasmProcessorUrl from "@opendaw/studio-core-wasm/wasm-processor.js?url"
import wasmOfflineWorkerUrl from "@opendaw/studio-core-wasm/wasm-offline-worker.js?worker&url"
import {boot} from "@/boot"
import {initializeColors} from "@opendaw/studio-enums"
import {DisplayPaint} from "@/ui/devices/DisplayPaint"
import {Browser} from "@opendaw/lib-dom"
import {mountMobileContestPage} from "@/ui/pages/contest/MobileContestPage"

initializeColors(document.documentElement)
DisplayPaint.initialize(document.documentElement)
const mobileContest = /^\\/contests\\/([^/]+)\\/?$/.exec(location.pathname)
if (Browser.isMobile() && mobileContest !== null) {
    mountMobileContestPage(document.body, mobileContest[1])
} else if (window.crossOriginIsolated) {
    const now = Date.now()
    boot({
        workersUrl,
        workletsUrl,
        wasmProcessorUrl,
        wasmOfflineWorkerUrl
    }, Browser.isMobile()).then(() => console.debug(`Booted in ${Math.ceil(Date.now() - now)}ms`))
} else {
    alert("crossOriginIsolated must be enabled")
}
