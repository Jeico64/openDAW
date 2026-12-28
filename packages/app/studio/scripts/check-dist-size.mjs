import {readdir, stat} from "node:fs/promises"
import {resolve, relative} from "node:path"

const directory = resolve(process.cwd(), process.argv[2] ?? "dist")
const reportThreshold = 20_000_000
const hardLimit = 25_000_000
const oversized = []

const walk = async current => {
    for (const entry of await readdir(current, {withFileTypes: true})) {
        const path = resolve(current, entry.name)
        if (entry.isDirectory()) {
            await walk(path)
        } else {
            const {size} = await stat(path)
            if (size > reportThreshold) {oversized.push({path, size})}
        }
    }
}

try {
    await walk(directory)
} catch (error) {
    console.error(`No se pudo inspeccionar ${directory}:`, error)
    process.exitCode = 1
}

if (oversized.length === 0) {
    console.log("No hay archivos mayores de 20 MB en dist/.")
} else {
    for (const file of oversized) {
        console.log(`${(file.size / 1_000_000).toFixed(2)} MB\t${relative(directory, file.path)}`)
    }
    if (oversized.some(({size}) => size > hardLimit)) {
        console.error("Hay archivos que superan el límite de 25 MB de Cloudflare Pages.")
        process.exitCode = 1
    }
}
