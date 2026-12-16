# Architecture and assignment coverage

The app is Android-only for the assignment. React Native and TypeScript provide the screens and call state. `react-native-webrtc` uses its native Android WebRTC implementation for camera capture, microphone capture, audio, and video. Kotlin provides the Android audio-route bridge. The local TCP signaling server and LAN discovery are implemented in the app process; no cloud service, STUN, TURN, or external server is used.

## Signaling flow

```text
Host (Android)                         Client (Android)
  TCP listener :8989                         |
  UDP host beacon :8988  <--- discovery ----|
          |                                  |
          |<------ TCP connect --------------|
          |<------ call-request -------------|
   accept or reject                          |
          |------ call-accepted/rejected --->|
          |<------ SDP offer ----------------|
          |------ SDP answer --------------->|
          |<------ ICE candidates ---------->|
          |<====== direct WebRTC media =====>|
          |<------ hangup ------------------->|
```

LAN discovery uses UDP broadcast as the assignment-permitted alternative to Android NSD. The host advertises a generated room ID and signaling port. A client can join a discovered host or type its IP. Room IDs are discovery/display identifiers; IP and the fixed signaling port identify the TCP endpoint. SDP and ICE stay on that local TCP socket. WebRTC ICE servers are empty, so networks that block peer-to-peer UDP or isolate wireless clients may prevent media connectivity.

## Lifecycle and recovery

- The host keeps its TCP listener open while waiting for a client and prompts before camera/microphone capture.
- The client sends a call request and starts media only after acceptance.
- Rejection, either peer's hangup, TCP errors, and socket closure update call state. The client can reconnect from the call screen.
- Ending or leaving the call stops media tracks, closes the peer connection and signaling socket, clears queued ICE/signaling messages, closes the host listener, and restores the previous Android audio route.
- Android permission denial prevents a call from starting; the host may keep hosting after denial and can reject the pending request.
- The app releases the call when its call screen unmounts. Background/foreground and interruption behavior must still be confirmed on physical devices; Android can suspend the process/network while backgrounded.

## Assignment checklist

See the root README for a requirement-by-requirement status, build commands, dependencies, and device-only deliverables.
