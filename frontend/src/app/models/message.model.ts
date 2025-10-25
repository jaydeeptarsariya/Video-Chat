export interface Message {
  id: string;
  sender: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  roomId: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'system';
  timestamp: Date;
  readBy: string[];
  editedAt?: Date;
  deletedAt?: Date;
}

export interface SendMessageRequest {
  roomId: string;
  content: string;
  type?: 'text' | 'image' | 'file' | 'system';
}


