# PROJECT_CONTEXT – lz-room-frame
Stand 2026-12-16 · erzeugt aus Issues, PRs, Doku, git log, Memory (keine Chats) · Verifikationsstatus je Punkt: getestet / nur gebaut / unklar

## Zweck, Zielgruppe, Reife, Version
- Mehrpersonen-Bildgestaltung für Meetingräume: beliebige Kamera rein, jede Person in eigener Kachel, raus an Zoom/Teams (virtuelle Kamera), NDI, Stream oder ATEM; KI-Framing-Presets, Kachel-Layouts, PTZ-Tracking per VISCA, ATEM-SuperSource-Crop, Steuerung per TCP 4198, HTTP/WebSocket 4197, Q-SYS-Plugin und Crestron-Beispiele (README).
- Öffentliches Repo, Lizenz proprietär und kostenlos nutzbar auch geschäftlich, Quelltext öffentlich aber nicht Open Source (README, LICENSE, Release-Notes v0.6.0). Electron, macOS, Windows, Linux.
- Erkennung lokal im Worker: RTMO-s (Pose) und OSNet (Wiedererkennung), ONNX Runtime (README, PR #6).
- Version: neuester Release v0.6.0 vom 2026-11-18 (gh release); package.json 0.6.0 stimmt überein.
- Reife: 0.x, 17 Commits flach, Start 2026-10-22 (git log).

## Entscheidungen (Datum, Quelle, wer: Nutzer/KI)
- 2026-10-22 Öffentliches Repo im Hausstil mit proprietärer Lizenz wie cable-planner (Commit 4a810e4; Memory: lz-room-frame; Nutzer).
- 2026-10-24 Detektion umgestellt von EfficientDet+BlazeFace auf RTMO-Pose und OSNet, damit Köpfe bei Halbgesichtern, Profil und von hinten gefunden werden (PR #6).
- 2026-10-24 Drei Bereiche statt fünf: Live, Einrichten, Profi (PR #9).
- 2026-10-24 Virtuelle Kamera mit Ein-Klick-Einrichtung auf Windows 11 und Linux (PR #12).
- 2026-11-18 Recht: ffmpeg-static (Mac arm64 nonfree, nicht weitergebbar) ersetzt durch eigenen GPL-Build ohne nonfree-Teile; Lizenztexte in der App, Info-Ansicht, Quellen am Release (PR #13; Memory: lz-room-frame).
- 2026-11-25 Epic "LZ Room" #22: herstelleroffenes Raumsystem statt Cisco/Crestron/Yealink/Q-SYS; Laptop nur ein USB-C-Kabel; Meeting läuft auf dem Raumrechner (#22; Memory: lz-room-epic; Nutzer; anwendungsnahe Namen bleiben aus öffentlichen Issues heraus).

## Abgelehnt oder verworfen (mit Grund)
- Ersetzt: EfficientDet-Lite0 und BlazeFace (zu schwach bei Randpersonen, PR #6).
- Ersetzt: nonfree ffmpeg-static (nicht weitergebbar, PR #13).
- Treiberloses Dual-Display am Mac gibt es nicht, auch Lightware UCX nutzt DisplayLink (Memory: lz-room-epic); deshalb Laptop nur ein Bild.
- Mikrofon bleibt Seriengerät, kein Eigenbau (Memory: lz-room-epic).

## Bekannte Bugs und Grenzen
- Releases bis v0.5.0 enthalten noch das nonfree-ffmpeg; Zurückziehen ist mit dem Nutzer zu klären, kein Beleg für Erledigung (Memory: lz-room-frame; PR #13).
- Geprüft nur am Mac mit Videodatei (NDI, UDP-Stream, VISCA gegen UDP-Listener); echte Kameras, PTZ, ATEM, Q-SYS, Crestron ungeprüft (Memory: lz-room-frame, Stand 2026-11-18).
- Fallen: MediaPipe-ModuleFactory (nur noch relevant, soweit MediaPipe genutzt wird, unbelegt nach PR #6), Renderer über Protokoll lzrf-app://, NDI-B-Frames Kennung LZRF (Memory: lz-room-frame).
- Drei offene Dependabot-PRs (#23 bis #25); Dependabot-Läufe für minimatch und tar schlugen am 2026-12-16 fehl (gh run list).

## Verifikationsstand je Kernfunktion
| Funktion | Stand | Beleg |
| --- | --- | --- |
| Engine, Tracking, Audio, Legal (Unit-Tests) | getestet lokal, kein CI-Workflow für Tests | test/engine.test.ts, tracking.test.ts, audio.test.ts, legal.test.ts; .github/workflows nur helpers.yml, release.yml |
| Framing, Layouts, Szenen mit Videodatei | getestet auf Mac | Memory: lz-room-frame |
| NDI, UDP-Stream, VISCA (Listener) | getestet nur gegen Ersatz, ohne echtes Gerät | Memory: lz-room-frame |
| PTZ-Kamera, ATEM, Q-SYS, Crestron | unklar, ungeprüft | Memory: lz-room-frame, docs/integrations |
| Virtuelle Kamera Win11/Linux | nur gebaut | PR #12 |
| Sprecher aus Audio (Mono, Stereo GCC-PHAT) | nur gebaut | Commit 68d6384 |
| Release-Bau drei Plattformen | getestet durch Releases bis v0.6.0 | release.yml, gh release |

## Abhängigkeiten zu anderen LZ-Repos
- lz-switcher-motion: Einheiten für ATEM-SuperSource-Crop (Memory: lz-room-frame).
- lz-scopes: GPL-ffmpeg-Build, scripts/ffmpeg-builds.json (PR #13).
- lz-media-station: Inhalts-Modus Display 2, drahtlos präsentieren (Memory: lz-room-epic, media-station#59/#60).
- lz-camera-bridge / ATEM: Steuerwege per VISCA, ATEM (unbelegt als Repo-Abhängigkeit).

## Offene Punkte (Issues)
#22 Epic LZ Room · #21 Raumsteuerung Companion/Web-Panel · #20 BYOD-Gadget Pi als USB-Kamera/Mikro/Lautsprecher · #19 Framing nach Sprecherposition aus Deckenmikrofon · #18 Audio-Engine Dante/AES67, Echo- und Rauschunterdrückung · #17 Raum-Shell (Kiosk, Kalender, zwei Displays) · #16 Lizenz für das offene Raumsystem klären (GPL/AGPL/Apache gegen die heutige proprietäre Lizenz) · #15 Test Echounterdrückung AEC3 gegen DTLN-aec · #14 Test Teams auf zwei Displays Linux gegen Windows. Offene PRs #23 bis #25 (Dependabot).

## Widersprüche Doku/Code
- Memory lz-room-frame nennt MediaPipe/EfficientDet, Code und README nutzen seit PR #6 RTMO/OSNet; Memory-Eintrag veraltet (Memory, PR #6).
- Keine Test-CI auf Pull Requests, obwohl tests vorhanden (workflows: nur helpers, release).
- Sonst keine gefunden (package.json 0.6.0 = Release v0.6.0).
