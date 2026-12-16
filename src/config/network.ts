export const SIGNALING_PORT = 8989;

export const WEBRTC_CONSTRAINTS = {
  audio: true,
  video: {
    frameRate: 24,
    facingMode: 'user',
  },
};

export const WEBRTC_CONFIGURATION = {
  // The assignment is LAN-only, so no cloud TURN/STUN service is required.
  iceServers: [],
};
