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
import {MobileMode} from "@/MobileMode"

initializeColors(document.documentElement)
DisplayPaint.initialize(document.documentElement)
MobileMode.initialize()

const mobileContest = /^\/contests\/([^/]+)\/?$/.exec(location.pathname)
if (Browser.isMobile() && mobileContest !== null) {
    mountMobileContestPage(document.body, mobileContest[1])
} else if (!window.crossOriginIsolated) {
    alert("crossOriginIsolated must be enabled")
} else {
    const now = Date.now()
    boot({
        workersUrl,
        workletsUrl,
        wasmProcessorUrl,
        wasmOfflineWorkerUrl
    }).then(() => {
        console.debug(`Booted in ${Math.ceil(Date.now() - now)}ms`)
        if (!Browser.isMobile()) {return}
        const notice = document.createElement("aside")
        notice.className = "mobile-notice"
        notice.setAttribute("role", "status")
        const message = document.createElement("span")
        message.textContent = "Mobile studio is experimental. Use landscape and save backups often."
        const close = document.createElement("button")
        close.type = "button"
        close.textContent = "Dismiss"
        close.addEventListener("click", () => notice.remove())
        notice.append(message, close)
        document.body.appendChild(notice)
    })
}
