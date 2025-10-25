export interface Call {
  id: string;
  participants: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  }[];
  roomId: string;
  type: 'one-to-one' | 'group';
  status: 'initiated' | 'ringing' | 'answered' | 'ended' | 'missed';
  startedAt: Date;
  endedAt?: Date;
  duration?: number;
  initiator: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  endedBy?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  endReason?: 'normal' | 'rejected' | 'timeout' | 'error';
}

export interface CreateCallRequest {
  participants: string[];
  type?: 'one-to-one' | 'group';
}

export interface UpdateCallStatusRequest {
  status: 'initiated' | 'ringing' | 'answered' | 'ended' | 'missed';
  endReason?: 'normal' | 'rejected' | 'timeout' | 'error';
}


