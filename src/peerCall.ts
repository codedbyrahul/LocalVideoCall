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
  const peer = useRef<any>(null);
  const localStreamRef = useRef<any>(null);
  const socket = useRef<any>(null);
  const server = useRef<any>(null);
  const pendingCandidates = useRef<any[]>([]);
  const pendingSignals = useRef<SignalMessage[]>([]);
  const receiveBuffer = useRef('');

  const flushSignals = useCallback(() => {
    const connection = socket.current;
    if (!connection) return;
    while (pendingSignals.current.length) {
      connection.write(`${JSON.stringify(pendingSignals.current.shift())}\n`);
    }
  }, []);

  const send = useCallback((message: SignalMessage) => {
    if (!socket.current) {
      pendingSignals.current.push(message);
      return;
    }
    socket.current.write(`${JSON.stringify(message)}\n`);
  }, []);

  const flushCandidates = useCallback(async () => {
    const connection = peer.current;
    while (connection?.remoteDescription && pendingCandidates.current.length) {
      await connection.addIceCandidate(pendingCandidates.current.shift());
    }
  }, []);

  const handleSignal = useCallback(
    async (message: SignalMessage) => {
      const connection = peer.current;
      if (!connection) return;
      if (message.type === 'offer') {
        await connection.setRemoteDescription(
          new RTCSessionDescription({ type: 'offer', sdp: message.sdp! }),
        );
        const answer = await connection.createAnswer();
        await connection.setLocalDescription(answer);
        send({ type: 'answer', sdp: answer.sdp });
        await flushCandidates();
      } else if (message.type === 'answer') {
        await connection.setRemoteDescription(
          new RTCSessionDescription({ type: 'answer', sdp: message.sdp! }),
        );
        await flushCandidates();
      } else if (message.type === 'candidate' && message.candidate) {
        const candidate = new RTCIceCandidate(message.candidate as any);
        if (connection.remoteDescription)
          await connection.addIceCandidate(candidate);
        else pendingCandidates.current.push(candidate);
      }
    },
    [flushCandidates, send],
  );

  const onSocketData = useCallback(
    (data: string | { toString: () => string }) => {
      receiveBuffer.current +=
        typeof data === 'string' ? data : data.toString();
      const lines = receiveBuffer.current.split('\n');
      receiveBuffer.current = lines.pop() || '';
      lines
        .filter(Boolean)
        .forEach(line => void handleSignal(JSON.parse(line)));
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
      if (event.candidate)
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

  const start = useCallback(async () => {
    setStatus('starting');
    setError(null);
    setSignalingReady(false);
    const connection = await setupPeer();
    if (role === 'host') {
      server.current = TcpSocket.createServer((client: any) => {
        socket.current = client;
        client.on('data', onSocketData);
        client.on('close', () => setStatus('disconnected'));
        client.on('error', (socketError: Error) => {
          setError(socketError.message);
          setStatus('signaling error');
        });
        flushSignals();
        setStatus('connected');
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
          socket.current.on('close', () => setStatus('disconnected'));
          socket.current.on('error', (socketError: Error) => {
            setError(socketError.message);
            setStatus('signaling error');
          });
          flushSignals();
          setStatus('connected');
          const offer = await connection.createOffer();
          await connection.setLocalDescription(offer);
          send({ type: 'offer', sdp: offer.sdp });
        },
      );
      socket.current.on('error', (socketError: Error) => {
        setError(socketError.message);
        setStatus('signaling error');
      });
    }
  }, [flushSignals, hostIp, onSocketData, role, send, setupPeer]);

  const stop = useCallback(() => {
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
    pendingCandidates.current = [];
    pendingSignals.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setStatus('idle');
  }, []);

  useEffect(() => stop, [stop]);
  return {
    localStream,
    remoteStream,
    status,
    error,
    signalingReady,
    start,
    stop,
  };
}
