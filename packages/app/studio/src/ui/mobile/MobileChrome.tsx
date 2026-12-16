import css from "./MobileChrome.sass?inline"
import {EmptyExec, Lifecycle, Terminator} from "@opendaw/lib-std"
import {createElement} from "@opendaw/lib-jsx"
import {Html} from "@opendaw/lib-dom"
import {StudioService} from "@/service/StudioService"
import {TransportGroup} from "@/ui/header/TransportGroup"
import {Workspace} from "@/ui/workspace/Workspace"

const className = Html.adoptStyleSheet(css, "MobileChrome")

type Construct = {
    lifecycle: Lifecycle
    service: StudioService
}

export const MobileHeader = ({lifecycle, service}: Construct) => {
    const projectName: HTMLElement = <span className="project-name">Sin proyecto</span>
    const projectLifecycle = lifecycle.own(new Terminator())
    lifecycle.own(service.projectProfileService.catchupAndSubscribe(optProfile => {
        projectLifecycle.terminate()
        optProfile.match({
            none: () => projectName.textContent = "Sin proyecto",
            some: profile => {
                const observer = (meta: typeof profile.meta) => projectName.textContent = meta.name
                projectLifecycle.own(profile.subscribeMetaData(observer))
                observer(profile.meta)
            }
        })
    }))
    return (
        <header className={Html.buildClassList(className, "header")}>
            <div className="brand">
                <strong>JEIK64STUDIOS</strong>
                <span>DAW</span>
                {projectName}
            </div>
            <TransportGroup lifecycle={lifecycle} service={service}/>
            <div className="actions">
                <button type="button" onclick={() => service.newProject().catch(EmptyExec)}>Nuevo</button>
                <button type="button" onclick={() => service.browseLocalProjects().catch(EmptyExec)}>Abrir</button>
                <button type="button" onclick={() => service.closeProject().catch(EmptyExec)}>Cerrar</button>
                <button type="button" onclick={() => service.exportBundle().catch(EmptyExec)}>Copia</button>
                <button type="button" onclick={() => service.exportMixdown().catch(EmptyExec)}>Audio</button>
                <button type="button" onclick={() => service.toggleSoftwareKeyboard()}>Teclado</button>
                <button type="button" onclick={() => window.open("https://jeico64.github.io/j64-os/", "_blank", "noopener,noreferrer")}>J64-OS</button>
            </div>
        </header>
    )
}

export const MobileFooter = ({lifecycle, service}: Construct) => {
    const entries: Array<{screen: Workspace.ScreenKeys, label: string}> = [
        {screen: "mobile-timeline", label: "Pistas"},
        {screen: "mobile-editor", label: "MIDI"},
        {screen: "mobile-browser", label: "Sonidos"},
        {screen: "mobile-devices", label: "Instrumentos"},
        {screen: "mobile-mixer", label: "Mezcla"}
    ]
    const buttons = new Map<Workspace.ScreenKeys, HTMLButtonElement>()
    const nav: HTMLElement = (
        <nav className={Html.buildClassList(className, "footer")}>
            {entries.map(({screen, label}) => {
                const button: HTMLButtonElement = (
                    <button type="button"
                            className="tab"
                            title={label}
                            aria-label={label}
                            onclick={() => service.switchScreen(screen)}>
                        <span>{label}</span>
                    </button>
                )
                buttons.set(screen, button)
                return button
            })}
        </nav>
    )
    lifecycle.ownAll(
        service.layout.screen.catchupAndSubscribe(owner => {
            const activeScreen = owner.getValue()
            buttons.forEach((button, screen) => button.classList.toggle("active", screen === activeScreen))
        }),
        service.projectProfileService.catchupAndSubscribe(optProfile => nav.classList.toggle("hidden", optProfile.isEmpty()))
    )
    return nav
}
