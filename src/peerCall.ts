import { useCallback, useEffect, useRef, useState } from 'react';
import TcpSocket from 'react-native-tcp-socket';
import {
  MediaStream,
  RTCIceCandidate,
  RTCPeerConnection,
  RTCSessionDescription,
  mediaDevices,
} from 'react-native-webrtc';
import {
  SIGNALING_PORT,
  WEBRTC_CONFIGURATION,
  WEBRTC_CONSTRAINTS,
} from './config/network';
import type { CallRole, SignalMessage } from './types/call';

export function usePeerCall(role: CallRole, hostIp?: string) {
  const [localStream, setLocalStream] = useState<any>(null);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState<string | null>(null);
  const [signalingReady, setSignalingReady] = useState(false);
  const [incomingCall, setIncomingCall] = useState(false);
  const [callAccepted, setCallAccepted] = useState(false);
  const [remoteHangup, setRemoteHangup] = useState(false);
  const peer = useRef<any>(null);
  const localStreamRef = useRef<any>(null);
  const socket = useRef<any>(null);
  const server = useRef<any>(null);
  const pendingCandidates = useRef<any[]>([]);
  const pendingSignals = useRef<SignalMessage[]>([]);
  const receiveBuffer = useRef('');
  const remotePeerIp = useRef<string | null>(hostIp || null);
  const setupPeerRef = useRef<() => Promise<any>>(async () => {
    throw new Error('Media setup is not ready.');
  });
  const writeSocket = useCallback((connection: any, payload: string) => {
    if (!connection || connection.destroyed || connection.writable === false) return false;
    try {
      return connection.write(payload);
    } catch {
      return false;
    }
  }, []);

  const flushSignals = useCallback(() => {
    const connection = socket.current;
    if (!connection) return;
    while (pendingSignals.current.length) {
      if (!writeSocket(connection, `${JSON.stringify(pendingSignals.current.shift())}\n`)) break;
    }
  }, [writeSocket]);

  const send = useCallback((message: SignalMessage) => {
    if (!socket.current) {
      pendingSignals.current.push(message);
      return;
    }
    writeSocket(socket.current, `${JSON.stringify(message)}\n`);
  }, [writeSocket]);

  const flushCandidates = useCallback(async () => {
    const connection = peer.current;
    while (connection?.remoteDescription && pendingCandidates.current.length) {
      await connection.addIceCandidate(pendingCandidates.current.shift());
    }
  }, []);

  const handleSignal = useCallback(
    async (message: SignalMessage) => {
      const connection = peer.current;
      if (message.type === 'call-request' && role === 'host') {
        setIncomingCall(true);
      } else if (message.type === 'call-accepted' && role === 'client') {
        setCallAccepted(true);
        setStatus('call accepted');
        const peerConnection = await setupPeerRef.current();
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        send({ type: 'offer', sdp: offer.sdp });
      } else if (message.type === 'call-rejected' || message.type === 'hangup') {
        if (message.type === 'hangup') setRemoteHangup(true);
        setCallAccepted(false);
        setIncomingCall(false);
        setStatus(message.type === 'call-rejected' ? 'call rejected' : 'disconnected');
        peer.current?.close?.();
        peer.current = null;
        localStreamRef.current?.getTracks().forEach((track: any) => track.stop());
        localStreamRef.current = null;
        setLocalStream(null);
        setRemoteStream(null);
      } else if (message.type === 'offer') {
        if (!connection) return;
        await connection.setRemoteDescription(
          new RTCSessionDescription({ type: 'offer', sdp: message.sdp! }),
        );
        const answer = await connection.createAnswer();
        await connection.setLocalDescription(answer);
        send({ type: 'answer', sdp: answer.sdp });
        await flushCandidates();
      } else if (message.type === 'answer') {
        if (!connection) return;
        await connection.setRemoteDescription(
          new RTCSessionDescription({ type: 'answer', sdp: message.sdp! }),
        );
        await flushCandidates();
      } else if (message.type === 'candidate' && message.candidate) {
        const candidate = new RTCIceCandidate(message.candidate as any);
        if (!connection) {
          pendingCandidates.current.push(candidate);
        } else if (connection.remoteDescription) {
          await connection.addIceCandidate(candidate);
        } else {
          pendingCandidates.current.push(candidate);
        }
      }
    },
    [flushCandidates, role, send],
  );

  const onSocketData = useCallback(
    (data: string | { toString: () => string }) => {
      receiveBuffer.current +=
        typeof data === 'string' ? data : data.toString();
      const lines = receiveBuffer.current.split('\n');
      receiveBuffer.current = lines.pop() || '';
      lines.filter(Boolean).forEach(line => {
        try {
          void handleSignal(JSON.parse(line)).catch(signalError => {
            setError(signalError instanceof Error ? signalError.message : 'Unable to handle signaling message.');
            setStatus('signaling error');
          });
        } catch (signalError) {
          setError(signalError instanceof Error ? signalError.message : 'Invalid signaling message.');
        }
      });
    },
    [handleSignal],
  );

  const setupPeer = useCallback(async () => {
    const stream = await mediaDevices.getUserMedia(WEBRTC_CONSTRAINTS);
    const connection = new RTCPeerConnection(WEBRTC_CONFIGURATION);
    stream.getTracks().forEach(track => connection.addTrack(track, stream));
    connection.addEventListener('track', (event: any) => {
      const incomingStream =
        event.streams?.[0] || new MediaStream([event.track]);
      setRemoteStream(incomingStream);
    });
    connection.addEventListener('icecandidate', (event: any) => {
      if (!event.candidate) return;
      const candidateAddress = String(event.candidate.address || '')
        .replace(/^::ffff:/i, '');
      const peerAddress = String(remotePeerIp.current || '').replace(/^::ffff:/i, '');
      const ipv4 = (value: string) => value.match(/^\d{1,3}(?:\.\d{1,3}){3}$/);
      if (ipv4(candidateAddress) && ipv4(peerAddress)) {
        const candidateSubnet = candidateAddress.split('.').slice(0, 3).join('.');
        const peerSubnet = peerAddress.split('.').slice(0, 3).join('.');
        if (candidateSubnet !== peerSubnet) return;
      }
      send({ type: 'candidate', candidate: event.candidate });
    });
    connection.addEventListener('connectionstatechange', () =>
      setStatus(connection.connectionState || 'connected'),
    );
    peer.current = connection;
    localStreamRef.current = stream;
    setLocalStream(stream);
    return connection;
  }, [send]);
  setupPeerRef.current = setupPeer;

  const handleSocketClose = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track: any) => track.stop());
    localStreamRef.current = null;
    peer.current?.close?.();
    peer.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setIncomingCall(false);
    setCallAccepted(false);
    setStatus('disconnected');
  }, []);

  const start = useCallback(async () => {
    socket.current?.destroy?.();
    peer.current?.close?.();
    localStreamRef.current?.getTracks().forEach((track: any) => track.stop());
    peer.current = null;
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    pendingCandidates.current = [];
    pendingSignals.current = [];
    setIncomingCall(false);
    setCallAccepted(false);
    setRemoteHangup(false);
    setStatus('starting');
    setError(null);
    setSignalingReady(false);
    if (role === 'host') {
      server.current = TcpSocket.createServer((client: any) => {
        socket.current = client;
        remotePeerIp.current = String(client.remoteAddress || '').replace(/^::ffff:/i, '') || null;
        client.on('data', onSocketData);
        client.on('close', handleSocketClose);
        setCallAccepted(false);
        setIncomingCall(false);
        client.on('error', (socketError: Error) => {
          setError(socketError.message);
          setStatus('signaling error');
        });
        flushSignals();
        setStatus('waiting for client');
      });
      server.current.on('listening', () => setSignalingReady(true));
      server.current.on('error', (serverError: Error) => {
        setError(serverError.message);
        setStatus('signaling error');
      });
      server.current.listen({ port: SIGNALING_PORT, host: '0.0.0.0' });
    } else {
      socket.current = TcpSocket.createConnection(
        { port: SIGNALING_PORT, host: hostIp, connectTimeout: 5000 },
        async () => {
          socket.current.on('data', onSocketData);
          socket.current.on('close', handleSocketClose);
          socket.current.on('error', (socketError: Error) => {
            setError(socketError.message);
            setStatus('signaling error');
          });
          flushSignals();
          setStatus('connected');
        },
      );
      socket.current.on('error', (socketError: Error) => {
        setError(socketError.message);
        setStatus('signaling error');
      });
    }
  }, [flushSignals, handleSocketClose, hostIp, onSocketData, role, send]);

  const acceptCall = useCallback(async () => {
    setIncomingCall(false);
    setCallAccepted(true);
    setStatus('connecting media');
    await setupPeer();
    send({ type: 'call-accepted' });
  }, [send, setupPeer]);

  const rejectCall = useCallback(() => {
    send({ type: 'call-rejected' });
    setIncomingCall(false);
    setStatus('call rejected');
  }, [send]);

  const requestCall = useCallback(() => {
    send({ type: 'call-request' });
    setStatus('waiting for host');
    setError(null);
  }, [send]);

  const stop = useCallback(() => {
    if (socket.current && !socket.current.destroyed) {
      writeSocket(socket.current, `${JSON.stringify({ type: 'hangup' })}\n`);
    }
    localStreamRef.current?.getTracks().forEach((track: any) => track.stop());
    localStreamRef.current = null;
    peer.current?._unregisterEvents?.();
    peer.current?.close?.();
    socket.current?.destroy?.();
    server.current?.close?.();
    peer.current = null;
    socket.current = null;
    server.current = null;
    setSignalingReady(false);
    setIncomingCall(false);
    setCallAccepted(false);
    setRemoteHangup(false);
    pendingCandidates.current = [];
    pendingSignals.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setStatus('idle');
  }, [writeSocket]);

  useEffect(() => stop, [stop]);
  return {
    localStream,
    remoteStream,
    status,
    error,
    signalingReady,
    incomingCall,
    callAccepted,
    remoteHangup,
    start,
    acceptCall,
    rejectCall,
    requestCall,
    stop,
  };
}
