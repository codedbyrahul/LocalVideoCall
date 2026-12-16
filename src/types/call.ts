export type CallRole = 'host' | 'client';

export type CallScreen = 'welcome' | 'host' | 'client' | 'call';

export type ConnectionStatus =
  | 'idle'
  | 'starting'
  | 'connected'
  | 'completed'
  | 'disconnected';

export type SignalMessage = {
  type: 'offer' | 'answer' | 'candidate';
  sdp?: string;
  candidate?: unknown;
};
