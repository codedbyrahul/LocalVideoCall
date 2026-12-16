# Architecture

```text
src/
├── components/        Shared presentation components
├── config/            Network and WebRTC constants
├── native/            React Native ↔ Kotlin module identifiers
├── screens/           Welcome, host, client, and call features
├── services/discovery.ts
├── services/webrtc/   Peer connection and LAN signaling service
├── theme/             Design tokens
└── types/             Shared domain types

android/app/src/main/java/com/videocallapp/
├── LocalVideoCallModule.kt
├── LocalVideoCallPackage.kt
├── MainActivity.kt
└── MainApplication.kt
```

The UI owns navigation state. The discovery service uses UDP broadcast on port 8988 to find hosts on the same LAN. The WebRTC service owns media capture, TCP signaling on port 8989, SDP/ICE exchange, and cleanup. Kotlin exposes the native lifecycle/API boundary required by the assignment.

```text
Client                         Host
  | -- UDP discover :8988 ----> |
  | <-- UDP room advertisement -|
  | -- TCP connect :8989 -----> |
  | <-- offer / answer / ICE -->|
  | <==== direct WebRTC media =>|
```

The Kotlin methods provide the required native Android integration boundary and lifecycle events. Media and signaling are currently implemented in the React Native services so the call path remains testable and explicit.
