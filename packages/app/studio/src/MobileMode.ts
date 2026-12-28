import {AnimationFrame} from "@opendaw/lib-dom"

const STORAGE_KEY = "opendaw-mobile-mode"

const isAndroid = /Android/i.test(navigator.userAgent)

const defaultLightMode = (): boolean => {
    const memory = (navigator as Navigator & {deviceMemory?: number}).deviceMemory
    return isAndroid || memory === undefined || memory <= 4
}

export namespace MobileMode {
    export const isLight = (): boolean => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY)
            if (stored === "light") {return true}
            if (stored === "studio") {return false}
        } catch (error) {
            console.warn("Could not read the mobile performance preference", error)
        }
        return defaultLightMode()
    }

    export const setLight = (light: boolean): void => {
        try {
            localStorage.setItem(STORAGE_KEY, light ? "light" : "studio")
        } catch (error) {
            console.warn("Could not save the mobile performance preference", error)
        }
        document.documentElement.classList.toggle("light-mode", light)
        AnimationFrame.maximumFramesPerSecond = light ? 30 : 60
    }

    export const initialize = (): void => {
        setLight(isLight())
    }
}
