import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { User } from '../models/user.model';
import { Message } from '../models/message.model';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  public socket: Socket | null = null;
  private connectedSubject = new BehaviorSubject<boolean>(false);
  private usersSubject = new BehaviorSubject<User[]>([]);
  private messagesSubject = new BehaviorSubject<{ [roomId: string]: Message[] }>({});

  public connected$ = this.connectedSubject.asObservable();
  public users$ = this.usersSubject.asObservable();
  public messages$ = this.messagesSubject.asObservable();

  constructor(private authService: AuthService) {
    this.authService.isAuthenticated$.subscribe(isAuth => {
      if (isAuth && !this.socket) {
        this.connect();
      } else if (!isAuth && this.socket) {
        this.disconnect();
      }
    });
  }

  private connect() {
    const token = this.authService.getToken();
    if (!token) return;

    this.socket = io(environment.socketUrl, {
      auth: { token }
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.connectedSubject.next(true);
      
      // Authenticate with the server
      this.socket?.emit('authenticate', { token });
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      this.connectedSubject.next(false);
    });

    this.socket.on('authenticated', (data: { user: User }) => {
      console.log('Socket authenticated:', data.user);
    });

    this.socket.on('auth_error', (error: { message: string }) => {
      console.error('Socket auth error:', error.message);
      this.authService.logout();
    });

    this.socket.on('user_status_changed', (data: { userId: string; status: string; lastSeen: Date }) => {
      this.updateUserStatus(data.userId, data.status, data.lastSeen);
    });

    this.socket.on('user-joined', (data: { userId: string; user: User; roomId: string }) => {
      console.log('User joined room:', data);
    });

    this.socket.on('user-left', (data: { userId: string; user: User; roomId: string }) => {
      console.log('User left room:', data);
    });

    this.socket.on('room-users', (data: { users: { userId: string; user: User }[] }) => {
      console.log('Users in room:', data.users);
    });

    this.socket.on('new-message', (message: Message) => {
      console.log('📨 Socket: Received new message:', message);
      this.addMessage(message);
    });

    this.socket.on('offer', (data: { offer: RTCSessionDescriptionInit; roomId: string; fromUserId: string; fromUser: User }) => {
      console.log('Received offer:', data);
    });

    this.socket.on('answer', (data: { answer: RTCSessionDescriptionInit; roomId: string; fromUserId: string; fromUser: User }) => {
      console.log('Received answer:', data);
    });

    this.socket.on('ice-candidate', (data: { candidate: RTCIceCandidateInit; roomId: string; fromUserId: string }) => {
      console.log('Received ICE candidate:', data);
    });

    this.socket.on('error', (error: { message: string }) => {
      console.error('Socket error:', error.message);
    });
  }

  private disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connectedSubject.next(false);
    }
  }

  private updateUserStatus(userId: string, status: string, lastSeen: Date) {
    const currentUsers = this.usersSubject.value;
    const updatedUsers = currentUsers.map(user => 
      user.id === userId 
        ? { ...user, status: status as any, lastSeen: new Date(lastSeen) }
        : user
    );
    this.usersSubject.next(updatedUsers);
  }

  private addMessage(message: Message) {
    const currentMessages = this.messagesSubject.value;
    const roomMessages = currentMessages[message.roomId] || [];
    const updatedRoomMessages = [...roomMessages, message];
    
    this.messagesSubject.next({
      ...currentMessages,
      [message.roomId]: updatedRoomMessages
    });
  }

  // Public methods
  joinRoom(roomId: string) {
    if (this.socket) {
      this.socket.emit('join-room', { roomId });
    }
  }

  leaveRoom(roomId: string) {
    if (this.socket) {
      this.socket.emit('leave-room', { roomId });
    }
  }

  sendMessage(roomId: string, content: string, type: string = 'text', receiverId?: string) {
    if (this.socket) {
      this.socket.emit('send-message', { roomId, content, type, receiverId });
    }
  }

  sendOffer(offer: RTCSessionDescriptionInit, roomId: string, targetUserId: string) {
    console.log('📡 Socket: Sending offer to user:', targetUserId, 'in room:', roomId);
    if (this.socket) {
      this.socket.emit('offer', { offer, roomId, targetUserId });
    }
  }

  sendAnswer(answer: RTCSessionDescriptionInit, roomId: string, targetUserId: string) {
    console.log('📡 Socket: Sending answer to user:', targetUserId, 'in room:', roomId);
    if (this.socket) {
      this.socket.emit('answer', { answer, roomId, targetUserId });
    }
  }

  sendIceCandidate(candidate: RTCIceCandidateInit, roomId: string, targetUserId: string) {
    console.log('📡 Socket: Sending ICE candidate to user:', targetUserId, 'in room:', roomId);
    if (this.socket) {
      this.socket.emit('ice-candidate', { candidate, roomId, targetUserId });
    }
  }

  updateStatus(status: string) {
    if (this.socket) {
      this.socket.emit('user-status', { status });
    }
  }

  getMessagesForRoom(roomId: string): Observable<Message[]> {
    return new Observable(observer => {
      this.messages$.subscribe(messages => {
        observer.next(messages[roomId] || []);
      });
    });
  }

  getUsers(): Observable<User[]> {
    return this.users$;
  }

  isConnected(): boolean {
    return this.connectedSubject.value;
  }
}
