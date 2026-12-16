# Localink — Android LAN video calling

React Native + TypeScript client UI with a native Android WebRTC media stack. One device hosts a local TCP signaling listener and the other connects over the same Wi-Fi network or hotspot. Signaling and discovery stay on the LAN; media travels peer-to-peer. No cloud backend, hosted signaling, STUN, or TURN server is configured.

## Setup and run

Requirements: Node.js 22.11+, Android Studio/SDK, Java version required by the React Native Android template, and two Android devices on the same LAN.

1. Install dependencies with `npm install`.
2. Set `ANDROID_HOME` and create `android/local.properties` with `sdk.dir` if Android Studio has not configured it.
3. Start Metro with `npm start`.
4. Build/install on both devices with `npm run android` (or build the debug APK with `cd android && ./gradlew assembleDebug`).
5. On Device A, choose Host and start the server. On Device B, choose Client and select the discovered host or enter its IP. The host accepts or rejects the request.

The debug APK output is `android/app/build/outputs/apk/debug/app-debug.apk`. Use a physical device pair for LAN broadcast and media validation. Some hotspot/router settings isolate devices or block peer-to-peer traffic.

## Dependencies

- `react-native` and `react`: app runtime and UI.
- `react-native-webrtc`: native Android WebRTC, media capture, SDP/ICE, and video rendering.
- `react-native-tcp-socket`: local signaling listener and client TCP connection.
- `react-native-udp`: LAN broadcast discovery and host advertisement.
- `react-native-safe-area-context`: safe-area layout.
- Kotlin `LocalVideoCall` module: Android audio route selection and restoration.

No external server or cloud SDK is used. The media stack is native WebRTC via the React Native package; signaling is in TypeScript over a local TCP socket. Android NSD was not used; UDP broadcast is the discovery alternative.

## Requirements review

| PDF requirement | Implementation/status |
| --- | --- |
| Host/client modes; local server start/stop; unique room ID | Implemented in screens, TCP service, and generated room ID. |
| Discovery or manual host IP; connection status/failure | UDP discovery, IP entry, visible signaling status/errors. |
| Incoming request and accept/reject | Client sends `call-request`; host prompts and returns acceptance/rejection. |
| Two-way audio/video and local/remote previews | WebRTC offer/answer, local ICE only, `RTCView` previews. Requires physical-device validation. |
| Camera/mic toggle, camera switch, end call | Media track controls, WebRTC camera switch, hangup signaling and cleanup. |
| Kotlin/native Android integration | WebRTC package provides native media. Kotlin bridge controls Android speaker route and restores prior audio state. |
| Disconnects, termination, resource release | Socket/peer state handlers, hangup message, track/socket/peer cleanup. Client offers reconnect. |
| Background/foreground, interruption, permission denial | Backgrounding ends the active call and releases media/signaling resources; foregrounding reopens host listener or client request. Permissions are requested at the appropriate call step. Android audio interruption behavior still needs physical-device verification; no foreground service is included. |
| Architecture, signaling flow, setup, dependencies, limitations | Documented here and in `docs/architecture.md`. |
| APK and successful two-device recording | Build output can be generated locally; no recording or two-device success claim is made without physical-device run. |

## Known limitations and final acceptance

- There is no call queue: the signaling listener is intended for one client at a time.
- The room ID is shown/advertised for discovery, while the TCP endpoint uses host IP and port 8989; it is not a secret or authentication token.
- LAN-only ICE with no STUN/TURN depends on both devices permitting direct local UDP traffic.
- UDP broadcast may be blocked by the network. Manual IP entry is the fallback.
- Background calling is intentionally not maintained as a foreground service. Background/foreground recovery and Android audio interruption behavior must be verified on target devices.
- APK installation, camera/mic behavior, camera switching, audio routing, and the assignment's disconnect/background scenarios remain device acceptance checks. A screen recording must be captured from the two-device run.

## Android build and validation

```sh
npx tsc --noEmit --skipLibCheck
npm test -- --runInBand
cd android && ./gradlew assembleDebug
```

The assignment's network/media acceptance scenarios cannot be established by unit/build checks; run them on two physical Android devices and include a screen recording with submission.
