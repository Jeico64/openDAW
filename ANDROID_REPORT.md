# Informe de preparación Android y PWA

## Resumen ejecutivo

La rama `feat/android-full-prep` parte de `main` y contiene el merge limpio de 20 commits disponibles de `andremichelle/openDAW`. Incluye los cambios móviles/PWA, el diagnóstico, el proyecto Capacitor, los workflows de APK y la reserva fallible de memoria Rust. No se añadieron keystores ni credenciales.

El build web y la APK debug se compilaron con éxito en GitHub Actions. La APK está disponible como artifact; no tiene firma fija porque no hay Secrets de firma configurados. Queda un bloqueo concreto para Cloudflare Pages: el escaneo remoto encontró un WASM de ONNX Runtime de 29.52 MB, por encima del máximo de 25 MB por archivo. El build local de Studio sigue limitado por OOM (código 137) y este entorno no tiene Android SDK.

## Estado por fase

| Fase | Estado | Resultado y límites |
|---|---|---|
| 0. Inspección y upstream | Completada | Revisados `plans/pwa.md`, `LICENSE`, `package.json` y workflows. Upstream accesible; 20 commits integrados en la rama sin conflicto destructivo. |
| 1. CI, tipos y pruebas base | Completada | Node 23, Storage de pruebas y fixes de tipos/tests incorporados. El setup de Vitest de `studio/core` también recibe un polyfill completo porque `RecordMidi.test.ts` fallaba al limpiar un `localStorage` inexistente. |
| 2. Android y UX táctil | Completada | Se permite el acceso móvil y se incorporaron ajustes táctiles, modo Ligero, audio y reanudación. |
| 3. RAM, WASM y almacenamiento | Completada con límites | Gestión de memoria WCLAP, timeout/serialización de render offline, persistencia y cuota. `WebAssembly.instantiateStreaming` se usa donde corresponde. No se implementó `Range` en la respuesta interceptada por Android. |
| 4. Diagnóstico y pruebas | Completada | `?diag=1` informa estado del dispositivo, audio, almacenamiento, heap JS, underruns y memoria lineal WASM; modo Ligero/Estudio persistido. |
| 5. PWA y Cloudflare Pages | Parcial | Manifest, iconos, SW, `_headers`, `_redirects` y escáner listos. La ejecución remota encontró `assets/ort-wasm-simd-threaded.jsep-Dt5UNR3U.wasm` de 29.52 MB, que excede el límite de Cloudflare Pages de 25 MB. El workflow Android lo presenta como advertencia y no bloquea la APK. Se usa COEP `credentialless` en vez del `require-corp` descrito en partes del plan PWA. |
| 6. APK con Capacitor | Completada | El workflow remoto compiló la app, sincronizó Capacitor, produjo `app-debug.apk` y subió `openDAW-android-debug` (48,328,686 bytes). No se configuró firma fija ni se añadió un keystore; las actualizaciones persistentes requieren configurar los cuatro Secrets. |
| 7. Rust/WASM | Completada | Rust y el target wasm estaban instalados. Se cambiaron asignaciones infalibles por reservas fallibles y degradación segura. No se creó workflow Rust redundante. |
| 8. Informe y PR | Completada con límite documentado | Informe y PR en español preparados sin fusionar. Workflow Android remoto exitoso; el límite del asset para Pages queda documentado como pendiente. |

## Plan PWA y licencia

`plans/pwa.md` describe builds Vite inmutables bajo directorios de release, un Service Worker de alcance raíz con cacheo runtime, límites offline para servicios cloud y aislamiento COOP/COEP obligatorio para AudioWorklet y SharedArrayBuffer. La implementación conserva la idea de cacheo runtime y las cabeceras; no implementa todavía todas las propuestas avanzadas del plan, como precache selectivo, consentimiento antes de descargar una actualización y la capa observable común de conectividad. El cacheo offline solo cubre recursos visitados.

La licencia del repositorio es **GNU AGPL versión 3 o posterior**. Hay que conservar sus avisos y cumplir sus obligaciones al distribuir o prestar acceso de red al software. Esto no es asesoramiento legal.

## Archivos de esta rama

El inventario exacto respecto a `main` se incluye al final de este informe. Comprende los 20 commits del upstream integrados y los cambios de la preparación Android/PWA; el comando reproducible para comprobarlo es:

```sh
git diff --name-only main...feat/android-full-prep
```

Los archivos de mayor relevancia incluyen:

- `.github/workflows/android-apk.yml`, `.github/workflows/deploy.yml`
- `packages/app/studio/capacitor.config.ts`, `packages/app/studio/android/`
- `packages/app/studio/public/manifest.webmanifest`, `sw.js`, `_headers`, `_redirects` e iconos
- `packages/app/studio/src/MobileDiagnostics.ts`, `MobileMode.ts`, `boot.ts`
- `packages/studio/core/src/OfflineWorkerController.ts` y sus pruebas
- `packages/studio/core-wasm/src/wclap/wclap-bridge.ts` y sus pruebas
- `crates/engine/src/plugin_memory.rs` y cambios de reserva fallible en el engine
- `packages/studio/core/vitest.setup.ts`, con polyfill completo de `Storage`

## Validación local

| Comprobación | Resultado |
|---|---|
| TypeScript de `packages/app/studio` (`tsc --noEmit`) | **Pasó** |
| TypeScript de `@opendaw/studio-core-wasm` (`typecheck`) | **Pasó** |
| Build TypeScript de `@opendaw/studio-core` | **Pasó** |
| Vitest `packages/app/studio` con un worker | **Pasó:** 89 archivos, 684 pruebas; 4 omitidas |
| Vitest `packages/studio/core` con un worker y polyfill | **Pasó:** 159 archivos, 1 omitido; 1,693 pruebas; 2 omitidas |
| Suites dirigidas de render offline, WCLAP y Service Worker | **Pasaron** en las ejecuciones dirigidas previas |
| `cargo check` para wasm y `cargo test -p engine --lib` | **Pasaron:** 349 pruebas Rust |
| Suite monorepo completa | **Parcial**: Turbo completó 49 tareas de 54 antes de fallar en el build de `studio-matchering`: rustup informó que no podía elegir Cargo porque no había toolchain predeterminado en el subprocess. En la repetición Vitest, varios workers terminaron con `ERR_IPC_CHANNEL_CLOSED`; Studio y core se reejecutaron con un worker y pasaron. `core-wasm` volvió a terminar con código 137 al ejecutar la prueba pesada de muestras largas / WebCLAP. |
| Build web de Studio | **No generado**: el build y el intento alternativo de Vite terminaron con código 137 (OOM). |
| APK local | **No ejecutada**: no hay Android SDK instalado. |
| Escaneo `dist/` de archivos >20 MB | **Ejecutado en GitHub Actions**: encontró `assets/ort-wasm-simd-threaded.jsep-Dt5UNR3U.wasm` de **29.52 MB**, que excede el máximo de 25 MB de Pages. El chequeo produce advertencia y permite continuar el empaquetado Android. En el entorno local no existe `dist/` por el OOM. |
| Build web y APK en GitHub Actions | **Pasó** en la ejecución manual [52249466707](https://github.com/Jeico64/openDAW/actions/runs/52249466707): build completo, sincronización Capacitor, `assembleDebug` y publicación del artifact `openDAW-android-debug` (48,328,686 bytes). No había secretos de firma; los pasos de release se omitieron. |
| Workflow disparado por el evento del PR | **Requiere aprobación de Actions** (`action_required`, sin jobs); el mismo workflow se lanzó manualmente y completó con éxito en la ejecución enlazada arriba. |

Los fallos de worker/código 137 se observaron en este entorno limitado; no equivalen a fallos funcionales reproducibles de los tests individuales que sí pasaron. El workflow remoto usa Node 23, Java 21 y prepara Rust, WASM y Binaryen antes de compilar.

## Guía desde un teléfono Android, sin PC

### Descargar e instalar el artifact

1. Abre el repositorio en GitHub desde el navegador o la app, entra en **Pull requests** y abre el PR de esta rama.
2. En **Actions**, abre la ejecución exitosa [52249466707](https://github.com/Jeico64/openDAW/actions/runs/52249466707) y descarga el artifact ZIP `openDAW-android-debug`. Para las ejecuciones futuras, busca el workflow **APK Android openDAW** en la rama del PR. Con los Secrets configurados, el artifact será `openDAW-android-release`.
3. En **Archivos**, descomprime el ZIP, abre el APK y autoriza temporalmente la instalación desde esa fuente si Android lo solicita.
4. Una APK debug permite probar la app, pero una APK posterior firmada con otra clave no puede actualizarla conservando sus datos locales. No borres la clave release: es necesaria para cada actualización firmada.

### Guardar una clave fija en GitHub Secrets

1. Desde el teléfono, genera un keystore propio en un entorno local confiable (por ejemplo, Termux con Java/keytool). Conserva una copia cifrada fuera del repositorio y no compartas el archivo ni su contenido en issues, PRs o chats.
2. Codifica ese archivo en Base64 en el teléfono y crea cuatro secretos de Actions en **Settings → Secrets and variables → Actions → New repository secret**:
   - `ANDROID_KEYSTORE_BASE64`: contenido Base64 del keystore.
   - `KEYSTORE_PASSWORD`: contraseña del keystore.
   - `KEY_ALIAS`: alias exacto de la clave.
   - `KEY_PASSWORD`: contraseña de la clave.
3. En una ejecución siguiente, el workflow genera el artifact release usando esa misma clave. Si falta cualquiera de los cuatro Secrets, genera una APK debug y advierte que no sirve como clave estable de actualización.

### Diagnóstico móvil

1. Abre la PWA desplegada bajo HTTPS en Cloudflare Pages y añade `?diag=1` a la URL, por ejemplo `https://<tu-dominio-pages>/?diag=1`.
2. El panel cerrable muestra aislamiento, SharedArrayBuffer, RAM/CPU reportadas por el navegador, cuota de almacenamiento, `AudioContext`, memoria de heap **solo JS**, memoria WASM lineal real y underruns.
3. Usa el botón del panel para alternar **Modo Ligero / Modo Estudio** y comparar métricas. La disponibilidad de APIs depende de Android y de la implementación del navegador/WebView.

### Capacitor WebView frente a TWA

La APK actual empaqueta la app en Capacitor y la sirve desde el WebView local HTTPS; tiene integración nativa y no depende de que la app shell se descargue en cada arranque. A cambio, capacidades como `SharedArrayBuffer`, aislamiento, AudioWorklet, codecs y políticas de memoria dependen de la versión del Android System WebView. El cliente interceptador añade las cabeceras COOP/COEP/CORP y fija `application/wasm`, pero no implementa respuestas `Range`.

Una **Trusted Web Activity (TWA)** abre la PWA HTTPS en Chrome con el motor completo del navegador, lo que suele dar mayor paridad con la web para WASM/AudioWorklet. Requiere dominio HTTPS, asociación Digital Asset Links y validación de firma; necesita conexión para la primera descarga y su comportamiento offline depende del Service Worker/runtime cache. No aporta el mismo acceso a archivos nativos que Capacitor. Para comparar, hay que desplegar primero en Pages y comprobar `crossOriginIsolated`, audio, almacenamiento y exportación en ambos entornos.

## Parche Rust pendiente

No hay parche Rust pendiente: `cargo` y `rustc` con `wasm32-unknown-unknown` estaban disponibles y la reserva fallible ya está integrada. Por ello no corresponde copiar un parche alternativo ni dejar el cambio solo como propuesta.

## Inventario íntegro

- `.github/workflows/android-apk.yml`
- `.github/workflows/deploy.yml`
- `ANDROID_REPORT.md`
- `crates/engine/src/audio_unit/wiring.rs`
- `crates/engine/src/composite.rs`
- `crates/engine/src/lib.rs`
- `crates/engine/src/plugin_audio_effect.rs`
- `crates/engine/src/plugin_instrument.rs`
- `crates/engine/src/plugin_memory.rs`
- `crates/engine/src/plugin_midi_effect.rs`
- `crates/math/src/curve.rs`
- `crates/math/tests/curve.rs`
- `crates/signalsmith/src/stretch.rs`
- `crates/stock-devices/device-tubular/src/lib.rs`
- `docs/error-triage.md`
- `package-lock.json`
- `packages/app/manual/public/devices/audio/crusher.md`
- `packages/app/manual/public/devices/audio/delay.md`
- `packages/app/manual/public/devices/audio/gate.md`
- `packages/app/manual/public/mixer.md`
- `packages/app/studio/android/.gitignore`
- `packages/app/studio/android/app/.gitignore`
- `packages/app/studio/android/app/build.gradle`
- `packages/app/studio/android/app/proguard-rules.pro`
- `packages/app/studio/android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java`
- `packages/app/studio/android/app/src/main/AndroidManifest.xml`
- `packages/app/studio/android/app/src/main/java/studio/opendaw/app/IsolatedWebViewClient.java`
- `packages/app/studio/android/app/src/main/java/studio/opendaw/app/MainActivity.java`
- `packages/app/studio/android/app/src/main/res/drawable-land-hdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-land-mdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-land-xhdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-land-xxhdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-land-xxxhdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-port-hdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-port-mdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-port-xhdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-port-xxhdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-port-xxxhdpi/splash.png`
- `packages/app/studio/android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml`
- `packages/app/studio/android/app/src/main/res/drawable/ic_launcher_background.xml`
- `packages/app/studio/android/app/src/main/res/drawable/splash.png`
- `packages/app/studio/android/app/src/main/res/layout/activity_main.xml`
- `packages/app/studio/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml`
- `packages/app/studio/android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml`
- `packages/app/studio/android/app/src/main/res/mipmap-hdpi/ic_launcher.png`
- `packages/app/studio/android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png`
- `packages/app/studio/android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png`
- `packages/app/studio/android/app/src/main/res/mipmap-mdpi/ic_launcher.png`
- `packages/app/studio/android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png`
- `packages/app/studio/android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xhdpi/ic_launcher.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png`
- `packages/app/studio/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png`
- `packages/app/studio/android/app/src/main/res/values/ic_launcher_background.xml`
- `packages/app/studio/android/app/src/main/res/values/strings.xml`
- `packages/app/studio/android/app/src/main/res/values/styles.xml`
- `packages/app/studio/android/app/src/main/res/xml/file_paths.xml`
- `packages/app/studio/android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java`
- `packages/app/studio/android/build.gradle`
- `packages/app/studio/android/gradle.properties`
- `packages/app/studio/android/gradle/wrapper/gradle-wrapper.jar`
- `packages/app/studio/android/gradle/wrapper/gradle-wrapper.properties`
- `packages/app/studio/android/gradlew`
- `packages/app/studio/android/gradlew.bat`
- `packages/app/studio/android/settings.gradle`
- `packages/app/studio/android/variables.gradle`
- `packages/app/studio/capacitor.config.ts`
- `packages/app/studio/index.html`
- `packages/app/studio/package.json`
- `packages/app/studio/public/_headers`
- `packages/app/studio/public/_redirects`
- `packages/app/studio/public/app-icon.svg`
- `packages/app/studio/public/images/opendaw-192.png`
- `packages/app/studio/public/images/opendaw-512.png`
- `packages/app/studio/public/manifest.webmanifest`
- `packages/app/studio/public/sw.js`
- `packages/app/studio/scripts/check-dist-size.mjs`
- `packages/app/studio/src/MobileDiagnostics.ts`
- `packages/app/studio/src/MobileMode.ts`
- `packages/app/studio/src/boot.ts`
- `packages/app/studio/src/main.sass`
- `packages/app/studio/src/main.ts`
- `packages/app/studio/src/opendaw-api/WclapCatalog.test.ts`
- `packages/app/studio/src/opendaw-api/WclapIndex.ts`
- `packages/app/studio/src/service-worker.test.ts`
- `packages/app/studio/src/service/StudioService.ts`
- `packages/app/studio/src/service/WclapFrame.tsx`
- `packages/app/studio/src/service/WclapMissing.test.ts`
- `packages/app/studio/src/storage/StorageUsage.ts`
- `packages/app/studio/src/test/setup.ts`
- `packages/app/studio/src/ui/browse/PresetService.ts`
- `packages/app/studio/src/ui/call/CallTile.tsx`
- `packages/app/studio/src/ui/devices/instruments/PlayfieldDeviceEditor/SlotGrid.test.ts`
- `packages/app/studio/src/ui/devices/instruments/PlayfieldDeviceEditor/SlotGrid.tsx`
- `packages/app/studio/src/ui/pages/PreferencesPage.tsx`
- `packages/app/studio/src/ui/pages/SampleEditorPage.tsx`
- `packages/app/studio/src/ui/pages/sample-editor/SamplePlayer.test.ts`
- `packages/app/studio/src/ui/pages/sample-editor/SamplePlayer.ts`
- `packages/app/studio/src/ui/spotlight/SpotlightCreate.ts`
- `packages/app/studio/src/ui/timeline/tracks/audio-unit/clips/GroupClipLauncher.test.ts`
- `packages/app/studio/src/ui/timeline/tracks/audio-unit/clips/GroupClipLauncher.ts`
- `packages/app/studio/vitest.config.ts`
- `packages/lib/box/src/graph.ts`
- `packages/lib/box/src/graph.validation.test.ts`
- `packages/lib/box/src/pointer.ts`
- `packages/lib/box/src/primitive.ts`
- `packages/lib/dom/src/frames.ts`
- `packages/lib/fusion/src/opfs/OpfsProtocol.ts`
- `packages/lib/fusion/src/opfs/OpfsWorker.test.ts`
- `packages/lib/fusion/src/opfs/OpfsWorker.ts`
- `packages/lib/std/src/curve.ts`
- `packages/studio/adapters/src/RingBuffer.test.ts`
- `packages/studio/adapters/src/RingBuffer.ts`
- `packages/studio/adapters/src/VaryingTempoMap.test.ts`
- `packages/studio/adapters/src/protocols.ts`
- `packages/studio/adapters/src/soundfont/SoundfontBank.ts`
- `packages/studio/core-wasm/src/boot.ts`
- `packages/studio/core-wasm/src/engine-modules.ts`
- `packages/studio/core-wasm/src/nam-bridge.ts`
- `packages/studio/core-wasm/src/offline-worker.ts`
- `packages/studio/core-wasm/src/processor.ts`
- `packages/studio/core-wasm/src/soundfont-simplify.ts`
- `packages/studio/core-wasm/src/wclap/clap-abi.ts`
- `packages/studio/core-wasm/src/wclap/wclap-bridge.ts`
- `packages/studio/core-wasm/test/bundle.test.ts`
- `packages/studio/core-wasm/test/describe-engine-trap.test.ts`
- `packages/studio/core-wasm/test/engine-state-on-stop.test.ts`
- `packages/studio/core-wasm/test/midi-output.test.ts`
- `packages/studio/core-wasm/test/modulation-strip-volume.test.ts`
- `packages/studio/core-wasm/test/nam-bridge.test.ts`
- `packages/studio/core-wasm/test/param-mapping-parity.test.ts`
- `packages/studio/core-wasm/test/soundfont-global-zone.test.ts`
- `packages/studio/core-wasm/test/soundfont-simplify.test.ts`
- `packages/studio/core-wasm/test/wclap-bridge.test.ts`
- `packages/studio/core-wasm/test/wclap-midi-effect.test.ts`
- `packages/studio/core/src/AudioContexts.ts`
- `packages/studio/core/src/BufferUnderrunDetector.ts`
- `packages/studio/core/src/Engine.ts`
- `packages/studio/core/src/EngineFacade.ts`
- `packages/studio/core/src/EngineWorklet.ts`
- `packages/studio/core/src/HRClockWorker.ts`
- `packages/studio/core/src/OfflineEngineRenderer.ts`
- `packages/studio/core/src/OfflineWorkerController.test.ts`
- `packages/studio/core/src/OfflineWorkerController.ts`
- `packages/studio/core/src/RecordingWorklet.finalize.test.ts`
- `packages/studio/core/src/RecordingWorklet.ts`
- `packages/studio/core/src/Storage.ts`
- `packages/studio/core/src/StorageSave.test.ts`
- `packages/studio/core/src/Workers.ts`
- `packages/studio/core/src/capture/RecordAudio.test.ts`
- `packages/studio/core/src/capture/RecordAudio.ts`
- `packages/studio/core/src/dawproject/DawProjectService.test.ts`
- `packages/studio/core/src/dawproject/DawProjectService.ts`
- `packages/studio/core/src/io/browser/BrowserAudioInput.ts`
- `packages/studio/core/src/project/audio/AudioContentModifier.transients.test.ts`
- `packages/studio/core/src/project/audio/AudioContentModifier.ts`
- `packages/studio/core/src/project/audio/WarpMarkerGuard.test.ts`
- `packages/studio/core/src/project/audio/WarpMarkerGuard.ts`
- `packages/studio/core/src/samples/SampleRetention.test.ts`
- `packages/studio/core/src/samples/SampleStorage.ts`
- `packages/studio/core/src/soundfont/SoundfontStorage.ts`
- `packages/studio/core/src/ysync/Reconcile.ts`
- `packages/studio/core/src/ysync/YSyncWarpMarkers.test.ts`
- `packages/studio/core/vitest.setup.ts`
- `packages/studio/scripting/src/Api.ts`
- `packages/studio/scripting/src/impl/Common.ts`
- `packages/studio/scripting/src/impl/Fields.ts`
- `packages/studio/scripting/src/impl/timeline/Events.ts`
- `packages/studio/scripting/src/impl/timeline/TempoTrackImpl.ts`
- `packages/studio/scripting/src/test/Project.test.ts`
- `packages/studio/scripting/src/test/Timeline.test.ts`
