import dgram from 'react-native-udp';
import { useEffect, useRef, useState } from 'react';
import { acquireDiscoveryLock, releaseDiscoveryLock } from '../native';

export const DISCOVERY_PORT = 8988;
const BROADCAST_ADDRESS = '255.255.255.255';
const DISCOVERY_INTERVAL_MS = 1500;
const HOST_TTL_MS = 5000;

export type NearbyHost = {
  roomId: string;
  ip: string;
  signalingPort: number;
  name: string;
  lastSeen: number;
};

const encode = (message: unknown) => JSON.stringify(message);

export function useNearbyHosts() {
  const [hosts, setHosts] = useState<NearbyHost[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    acquireDiscoveryLock();
    const socket: any = dgram.createSocket({ type: 'udp4' });
    let active = true;
    const refresh = () => {
      const cutoff = Date.now() - HOST_TTL_MS;
      setHosts(current => current.filter(host => host.lastSeen > cutoff));
    };
    const request = () => {
      try {
        socket.send(
          encode({ type: 'localink-discover' }),
          undefined,
          undefined,
          DISCOVERY_PORT,
          BROADCAST_ADDRESS,
        );
      } catch (sendError) {
        if (active)
          setError(
            sendError instanceof Error
              ? sendError.message
              : 'Unable to search the local network.',
          );
      }
    };
    socket.on(
      'message',
      (message: { toString: () => string }, info: { address: string }) => {
        try {
          const payload = JSON.parse(message.toString());
          if (payload.type !== 'localink-host' || !payload.roomId) return;
          setHosts(current => {
            const host = {
              roomId: payload.roomId,
              ip: info.address,
              signalingPort: payload.signalingPort,
              name: payload.name || 'Localink Host',
              lastSeen: Date.now(),
            };
            return [...current.filter(item => item.ip !== host.ip), host];
          });
        } catch {
          // Ignore non-Localink UDP packets on the shared LAN.
        }
      },
    );
    socket.on(
      'error',
      (networkError: Error) => active && setError(networkError.message),
    );
    socket.on('listening', () => {
      socket.setBroadcast?.(true);
      request();
    });
    socket.bind(DISCOVERY_PORT);
    const requestTimer = setInterval(request, DISCOVERY_INTERVAL_MS);
    const refreshTimer = setInterval(refresh, DISCOVERY_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(requestTimer);
      clearInterval(refreshTimer);
      socket.close();
      releaseDiscoveryLock();
    };
  }, []);

  return { hosts, error };
}

export function useHostBeacon(
  enabled: boolean,
  roomId: string,
  signalingPort: number,
) {
  const roomRef = useRef(roomId);
  roomRef.current = roomId;
  useEffect(() => {
    if (!enabled) return;
    acquireDiscoveryLock();
    const socket: any = dgram.createSocket({ type: 'udp4' });
    const advertise = (address: string, port: number) =>
      socket.send(
        encode({
          type: 'localink-host',
          roomId: roomRef.current,
          signalingPort,
          name: 'Localink Host',
        }),
        undefined,
        undefined,
        port,
        address,
      );
    socket.on(
      'message',
      (
        message: { toString: () => string },
        info: { address: string; port: number },
      ) => {
        try {
          if (JSON.parse(message.toString()).type === 'localink-discover')
            advertise(info.address, info.port);
        } catch {
          /* Ignore unrelated packets. */
        }
      },
    );
    socket.on('error', (error: Error) => {
      console.warn('Localink host discovery error', error.message);
    });
    socket.on('listening', () => {
      socket.setBroadcast?.(true);
      advertise(BROADCAST_ADDRESS, DISCOVERY_PORT);
    });
    socket.bind(DISCOVERY_PORT);
    return () => {
      socket.close();
      releaseDiscoveryLock();
    };
  }, [enabled, signalingPort]);
}
