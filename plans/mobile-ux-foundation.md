# Jeik64studios DAW — mobile UX foundation

## Goal

Run the existing DAW engine on Android without forcing the desktop workspace into a phone-sized viewport. Keep the Rust/WebAssembly audio engine, StudioService, project model, storage and processing shared.

## First mobile workspace

- A separate mobile chrome with compact transport and project actions.
- A single full-screen panel per destination instead of the desktop multi-panel layout.
- Dedicated destinations for tracks, MIDI editing, sound browser, devices and mixer.
- Landscape-first presentation; controls remain reachable at touch sizes.
- The desktop App, Header, Footer and workspace layouts remain unchanged.

## Runtime and hosting

The studio requires a secure context, SharedArrayBuffer, AudioWorklet, WebAssembly SIMD and Origin Private File System. Production hosting must return:

- Cross-Origin-Opener-Policy: same-origin
- Cross-Origin-Embedder-Policy: require-corp
- Cross-Origin-Resource-Policy: cross-origin

The static _headers file is provided for a host that supports custom response headers, such as Cloudflare Pages. GitHub Pages alone is not the deployment target for the isolated DAW origin.

## APK route

The planned Android package is a Trusted Web Activity built with Bubblewrap, pointing at the installed web app. It is not a WebView wrapper around the desktop layout. A stable HTTPS origin, web manifest, production domain verification file at /.well-known/assetlinks.json, Android package id and signing certificate fingerprint are required before a trusted APK can be produced.

## Acceptance checks

1. Desktop route and all desktop screens continue to use the original workspace.
2. Android browser boots the shared engine and selects the mobile workspace.
3. Screen navigation switches a single panel without opening desktop multi-panel arrangements.
4. Project creation, project loading, bundle export, mixdown export and software keyboard remain callable.
5. Production response headers make crossOriginIsolated true.
6. Verify AudioContext, AudioWorklet, SharedArrayBuffer, OPFS, MIDI, import/export and sustained playback on a real Android device.
7. Build and sign the TWA APK only after the production origin and asset links are verified.

## Deliberately deferred

Offline caching of WASM, sample libraries and project assets is deferred. Aggressive precaching could consume significant phone storage or cache incompatible engine builds. Service-worker/offline behavior must be designed after the first online mobile build passes real-device tests.
