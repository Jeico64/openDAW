import type {CapacitorConfig} from "@capacitor/cli"

const config: CapacitorConfig = {
    appId: "studio.opendaw.app",
    appName: "openDAW Studio",
    webDir: "dist",
    server: {androidScheme: "https"}
}

export default config
