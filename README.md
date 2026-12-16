## Localink — local peer-to-peer calling

This project implements the assignment flow for an Android-only local video call:

- React Native + TypeScript host/client screens.
- `react-native-tcp-socket` for LAN-only JSON signaling on port `8989`.
- `react-native-udp` for LAN broadcast discovery on port `8988`.
- `react-native-webrtc` for camera/microphone capture, SDP offer/answer, ICE candidates, and remote video.
- Kotlin `LocalVideoCall` bridge for the native Android lifecycle/API boundary.
- Runtime camera and microphone permissions, media-track toggles, cleanup, and disconnect status.

### Signaling flow

```text
Host device                         Client device
     |                                     |
     |  TCP server :8989                   | TCP connect(host IP)
     |<---------- offer (SDP) -------------|
     |----------- answer (SDP) ----------->|
     |<------ ICE candidates (JSON) ------>|
     |<======= direct WebRTC media =======>|
```

The TCP channel carries signaling only; audio and video are exchanged directly by WebRTC. No cloud backend is used.

### Nearby-room flow

1. Device A selects **Host** and starts the local server.
2. Device A advertises its room ID and TCP signaling port over the local network.
3. Device B selects **Client**. The client sends discovery requests and renders live nearby hosts.
4. Device B selects **JOIN** on a discovered host, or enters the IP manually as a fallback.
5. The client opens TCP signaling, exchanges SDP and ICE, then both peers render local and remote media.

Discovery is limited to the same Wi-Fi network or hotspot. Android emulators generally do not share a usable LAN broadcast segment; use two physical Android devices for the acceptance test.

### Setup

1. Install Node 22+, Android Studio, and the Android SDK.
2. Set `ANDROID_HOME` or create `android/local.properties` with a valid `sdk.dir`.
3. Run `npm install`, then `npm start`.
4. Run the app on two Android devices using `npm run android`.
5. Put both devices on the same Wi-Fi network or hotspot. Start a host, then select the discovered room on the client.

### Validation

```sh
npm test -- --runInBand
npx tsc --noEmit --skipLibCheck
cd android && ./gradlew assembleDebug
```

The Gradle build requires a locally installed Android SDK. A manual host-IP field remains available when broadcast discovery is blocked by the router or hotspot.

### Assignment checklist

- [x] React Native + TypeScript host and client modes.
- [x] Local-only UDP discovery and TCP signaling; no cloud service.
- [x] WebRTC two-way audio/video, camera/microphone permissions, mute, camera toggle, speaker state, and end-call cleanup.
- [x] Kotlin `LocalVideoCall` native bridge registered through React Native autolinking.
- [x] Lifecycle cleanup and signaling disconnect status; ICE candidates are buffered until the signaling socket is ready.
- [x] README and architecture/signaling documentation.
- [ ] APK, screen recording, and two-device verification: these require an Android SDK plus two physical Android devices and must be produced during final acceptance testing.

### Fix: `WebRTC native module not found`

`react-native-webrtc` is a native module. Do not launch this project in Expo Go or rely on Metro reload after installing it. Build and install a new native Android binary:

```sh
npm install
cd android && ./gradlew clean && cd ..
npx react-native start --reset-cache
# in another terminal
npx react-native run-android
```

The devices/emulator must run that newly built APK. React Native autolinking detects `react-native-webrtc` and `react-native-tcp-socket`; no manual package registration is required beyond the project’s `LocalVideoCallPackage`.

This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

New apps use Swift Package Manager (SPM) for iOS dependencies. `init` sets this up for you, so you do not need CocoaPods or `pod install`.

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

When you add or remove a native library, the next iOS build picks up the change. To refresh the Swift Package Manager setup by hand, run:

```sh
npx react-native spm update
```

If `init` printed a warning that the Swift Package Manager setup failed, run this command in the project folder, then try again:

```sh
npx react-native spm add --deintegrate
```

#### Using CocoaPods instead

To create a new app with CocoaPods, add `--skip-spm` to the `init` command:

```sh
npx @react-native-community/cli@latest init MyApp --skip-spm
```

To switch an existing app from Swift Package Manager to CocoaPods, run:

```sh
npx react-native spm deinit
bundle install
cd ios && bundle exec pod install
```

With CocoaPods, run `bundle exec pod install` again each time you update your native dependencies. For more information, see the [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
