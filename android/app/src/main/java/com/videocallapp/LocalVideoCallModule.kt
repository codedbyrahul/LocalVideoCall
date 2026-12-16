package com.videocallapp

import android.content.Context
import android.media.AudioManager
import android.net.wifi.WifiManager
import android.os.Build
import com.facebook.react.bridge.WritableNativeMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import java.net.Inet4Address
import java.net.NetworkInterface

/** Android audio-route boundary. WebRTC owns camera/microphone capture and media tracks. */
class LocalVideoCallModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  private var previousMode = AudioManager.MODE_NORMAL
  private var previousSpeakerphone = false
  private var audioConfigured = false
  private var previousCommunicationDeviceId: Int? = null
  private var discoveryLock: WifiManager.MulticastLock? = null
  private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
    val hasFocus = change == AudioManager.AUDIOFOCUS_GAIN
    if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK || hasFocus) {
      context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit("audioFocusChanged", WritableNativeMap().apply { putBoolean("hasFocus", hasFocus) })
    }
  }

  override fun getName() = "LocalVideoCall"

  @ReactMethod
  fun acquireDiscoveryLock() {
    if (discoveryLock?.isHeld == true) return
    val wifiManager = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
    discoveryLock = wifiManager.createMulticastLock("LocalinkDiscovery").apply {
      setReferenceCounted(false)
      acquire()
    }
  }

  @ReactMethod
  fun releaseDiscoveryLock() {
    discoveryLock?.let { if (it.isHeld) it.release() }
    discoveryLock = null
  }

  @ReactMethod
  fun getLocalIpAddress(promise: Promise) {
    try {
      val interfaces = NetworkInterface.getNetworkInterfaces().toList()
        .filter { it.isUp && !it.isLoopback }
      val wifiAddress = interfaces
        .filter { it.name.startsWith("wlan", ignoreCase = true) || it.name.startsWith("ap", ignoreCase = true) }
        .flatMap { it.inetAddresses.toList() }
        .firstOrNull { it is Inet4Address && !it.isLoopbackAddress && it.isSiteLocalAddress }
      val address = wifiAddress ?: interfaces
        .flatMap { it.inetAddresses.toList() }
        .firstOrNull { it is Inet4Address && !it.isLoopbackAddress && it.isSiteLocalAddress }
      promise.resolve(address?.hostAddress)
    } catch (error: Exception) {
      promise.reject("NETWORK_ADDRESS_ERROR", "Unable to read the local network address", error)
    }
  }

  @ReactMethod
  fun setSpeakerphone(enabled: Boolean) {
    if (!audioConfigured) {
      previousMode = audioManager.mode
      previousSpeakerphone = audioManager.isSpeakerphoneOn
      audioConfigured = true
    }
    audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
    audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      if (previousCommunicationDeviceId == null) {
        previousCommunicationDeviceId = audioManager.communicationDevice?.id
      }
      val targetType = if (enabled) android.media.AudioDeviceInfo.TYPE_BUILTIN_SPEAKER else android.media.AudioDeviceInfo.TYPE_BUILTIN_EARPIECE
      audioManager.availableCommunicationDevices.firstOrNull { it.type == targetType }?.let {
        audioManager.setCommunicationDevice(it)
      }
    } else {
      @Suppress("DEPRECATION")
      run { audioManager.isSpeakerphoneOn = enabled }
    }
  }

  @ReactMethod
  fun restoreAudioRoute() {
    if (!audioConfigured) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val previous = previousCommunicationDeviceId?.let { id -> audioManager.availableCommunicationDevices.firstOrNull { it.id == id } }
      if (previous != null) audioManager.setCommunicationDevice(previous) else audioManager.clearCommunicationDevice()
      previousCommunicationDeviceId = null
    } else {
      @Suppress("DEPRECATION")
      run { audioManager.isSpeakerphoneOn = previousSpeakerphone }
    }
    audioManager.mode = previousMode
    audioManager.abandonAudioFocus(focusListener)
    audioConfigured = false
  }

  @ReactMethod fun addListener(eventName: String) { }
  @ReactMethod fun removeListeners(count: Int) { }
}
