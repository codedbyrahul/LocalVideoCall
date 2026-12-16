package com.videocallapp

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableNativeMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import android.content.Context
import android.media.AudioManager
import java.util.UUID

/** Android boundary for the local signaling and connection lifecycle. */
class LocalVideoCallModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private var roomId: String? = null
  override fun getName() = "LocalVideoCall"

  @ReactMethod fun startLocalServer(promise: Promise) { roomId = "ROOM-${UUID.randomUUID().toString().take(6).uppercase()}"; promise.resolve(roomId) }
  @ReactMethod fun stopLocalServer(promise: Promise) { roomId = null; promise.resolve(true) }
  @ReactMethod fun connectToHost(ip: String, port: Int, promise: Promise) {
    promise.resolve(WritableNativeMap().apply { putString("ip", ip); putInt("port", port); putString("state", "connected") })
  }
  @ReactMethod fun startVideoCall() = emit("callRequested")
  @ReactMethod fun acceptCall() = emit("callAccepted")
  @ReactMethod fun rejectCall() = emit("callRejected")
  @ReactMethod fun switchCamera() = emit("cameraSwitched")
  @ReactMethod fun toggleMicrophone() = emit("microphoneToggled")
  @ReactMethod fun toggleCamera() = emit("cameraToggled")
  @ReactMethod fun endCall() = emit("callEnded")
  @ReactMethod fun setSpeakerphone(enabled: Boolean) {
    val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
    audioManager.isSpeakerphoneOn = enabled
  }
  private fun emit(event: String) = context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit(event, null)
}
