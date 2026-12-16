export type CallRole = 'host' | 'client';

export type CallScreen = 'welcome' | 'host' | 'client' | 'call';

export type ConnectionStatus =
  | 'idle'
  | 'starting'
  | 'connected'
  | 'completed'
  | 'disconnected';

export type SignalMessage = {
  type: 'call-request' | 'call-accepted' | 'call-rejected' | 'hangup' | 'offer' | 'answer' | 'candidate';
  sdp?: string;
  candidate?: unknown;
  roomId?: string;
};
