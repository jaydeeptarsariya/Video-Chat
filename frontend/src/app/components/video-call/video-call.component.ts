import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { WebRTCService } from '../../services/webrtc.service';
import { SocketService } from '../../services/socket.service';

@Component({
  selector: 'app-video-call',
  template: `
    <div class="call-container">
      <!-- Header -->
      <div class="call-header">
        <div class="call-info">
          <mat-icon class="call-icon">video_call</mat-icon>
          <div class="call-details">
            <h2>Video Call</h2>
            <p>{{ callDuration }}</p>
          </div>
        </div>
        <button mat-icon-button (click)="endCall()" class="end-call-btn">
          <mat-icon>call_end</mat-icon>
        </button>
      </div>

      <!-- Main Video Area - 50/50 Split -->
      <div class="video-area">
        <!-- Local Video (Left Side) -->
        <div class="video-container local-video-container">
          <video #localVideo autoplay muted class="video-element"></video>
          <div *ngIf="isConnecting" class="connecting-overlay">
            <mat-spinner diameter="40"></mat-spinner>
            <h3>Connecting...</h3>
          </div>
          <div class="user-info">
            <span class="user-name">You</span>
            <div class="status-indicators">
              <mat-icon [class.muted]="!isVideoEnabled">videocam</mat-icon>
              <mat-icon [class.muted]="!isAudioEnabled">mic</mat-icon>
            </div>
          </div>
        </div>

        <!-- Remote Video (Right Side) -->
        <div class="video-container remote-video-container">
          <video #remoteVideo autoplay class="video-element"></video>
          <div *ngIf="!hasRemoteVideo && !isConnecting" class="no-video-overlay">
            <mat-icon>person</mat-icon>
            <p>Remote user's video is off</p>
          </div>
          <div class="user-info">
            <span class="user-name">Remote User</span>
            <div class="status-indicators">
              <mat-icon [class.muted]="!isRemoteAudioEnabled">mic</mat-icon>
              <mat-icon [class.muted]="!isRemoteVideoEnabled">videocam</mat-icon>
            </div>
          </div>
        </div>
      </div>

      <!-- Controls -->
      <div class="controls-bar">
        <button 
          mat-fab 
          class="control-btn" 
          [class.active]="isAudioEnabled" 
          (click)="toggleAudio()"
          matTooltip="Toggle Microphone">
          <mat-icon>{{ isAudioEnabled ? 'mic' : 'mic_off' }}</mat-icon>
        </button>

        <button 
          mat-fab 
          class="control-btn" 
          [class.active]="isVideoEnabled" 
          (click)="toggleVideo()"
          matTooltip="Toggle Camera">
          <mat-icon>{{ isVideoEnabled ? 'videocam' : 'videocam_off' }}</mat-icon>
        </button>

        <button 
          mat-fab 
          class="control-btn" 
          [class.active]="isScreenSharing" 
          (click)="toggleScreenShare()"
          matTooltip="Screen Share">
          <mat-icon>{{ isScreenSharing ? 'stop_screen_share' : 'screen_share' }}</mat-icon>
        </button>

        <button 
          mat-fab 
          class="control-btn chat-toggle" 
          [class.active]="showChat" 
          (click)="toggleChat()"
          matTooltip="Toggle Chat">
          <mat-icon>chat</mat-icon>
          <span *ngIf="unreadMessages > 0" class="notification-badge">{{ unreadMessages }}</span>
        </button>

        <button 
          mat-fab 
          class="control-btn danger" 
          (click)="endCall()"
          matTooltip="End Call">
          <mat-icon>call_end</mat-icon>
        </button>
      </div>

      <!-- Chat Panel -->
      <div class="chat-panel" [class.open]="showChat">
        <div class="chat-header">
          <h3>Chat</h3>
          <button mat-icon-button (click)="toggleChat()" class="close-chat-btn">
            <mat-icon>close</mat-icon>
          </button>
        </div>
        
        <div class="chat-messages" #chatMessages>
          <div *ngFor="let message of messages; trackBy: trackByMessageId" 
               class="message" 
               [class.own-message]="message.isOwn">
            <div class="message-content">
              <div class="message-header">
                <span class="sender-name">{{ message.senderName }}</span>
                <span class="message-time">{{ formatTime(message.timestamp) }}</span>
              </div>
              <div class="message-text">{{ message.content }}</div>
            </div>
          </div>
          <div *ngIf="messages.length === 0" class="no-messages">
            <mat-icon>chat_bubble_outline</mat-icon>
            <p>No messages yet</p>
          </div>
        </div>
        
        <div class="chat-input">
          <mat-form-field appearance="outline" class="message-input">
            <mat-label>Type a message...</mat-label>
            <input matInput 
                   [(ngModel)]="newMessage" 
                   (keydown.enter)="sendMessage()"
                   placeholder="Type a message...">
          </mat-form-field>
          <button mat-fab 
                  color="primary" 
                  (click)="sendMessage()" 
                  [disabled]="!newMessage.trim()"
                  class="send-btn">
            <mat-icon>send</mat-icon>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .call-container {
      display: grid;
      grid-template-rows: auto 1fr auto;
      height: 100vh;
      background: #1a1a1a;
      color: white;
      overflow: hidden;
    }

    .call-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 24px;
      background: rgba(0, 0, 0, 0.8);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .call-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .call-icon {
      color: #4caf50;
      font-size: 24px;
    }

    .call-details h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }

    .call-details p {
      margin: 0;
      font-size: 14px;
      color: rgba(255, 255, 255, 0.7);
    }

    .end-call-btn {
      color: #f44336;
    }

    .video-area {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2px;
      background: #000;
      overflow: hidden;
      min-height: 0;
    }

    .video-container {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #333;
      overflow: hidden;
    }

    .video-element {
      width: 100%;
      height: 100%;
      object-fit: cover;
      background: #333;
    }

    .connecting-overlay, .no-video-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.8);
      color: white;
      text-align: center;
    }

    .connecting-overlay h3, .no-video-overlay p {
      margin: 16px 0 8px 0;
      font-size: 18px;
    }

    .connecting-overlay p {
      margin: 0;
      color: rgba(255, 255, 255, 0.7);
    }

    .no-video-overlay mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      opacity: 0.5;
    }

    .user-info {
      position: absolute;
      bottom: 12px;
      left: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.7);
      padding: 6px 10px;
      border-radius: 16px;
      backdrop-filter: blur(10px);
      font-size: 12px;
    }

    .user-name {
      font-size: 14px;
      font-weight: 500;
    }

    .status-indicators {
      display: flex;
      gap: 4px;
    }

    .status-indicators mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: #4caf50;
    }

    .status-indicators mat-icon.muted {
      color: #f44336;
    }

    /* Removed old local video styles - now using grid layout */

    .controls-bar {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 16px;
      padding: 20px;
      background: rgba(0, 0, 0, 0.8);
      backdrop-filter: blur(10px);
    }

    .control-btn {
      width: 56px;
      height: 56px;
      background: rgba(255, 255, 255, 0.1);
      color: white;
      border: none;
      border-radius: 50%;
      transition: all 0.3s ease;
      position: relative;
    }

    .control-btn:hover {
      background: rgba(255, 255, 255, 0.2);
      transform: scale(1.05);
    }

    .control-btn.active {
      background: #4caf50;
    }

    .control-btn.danger {
      background: #f44336;
    }

    .control-btn.danger:hover {
      background: #d32f2f;
    }

    .notification-badge {
      position: absolute;
      top: -4px;
      right: -4px;
      background: #f44336;
      color: white;
      border-radius: 50%;
      width: 20px;
      height: 20px;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .chat-panel {
      position: absolute;
      top: 0;
      right: 0;
      width: 350px;
      height: 100%;
      background: white;
      color: #333;
      transform: translateX(100%);
      transition: transform 0.3s ease;
      display: flex;
      flex-direction: column;
      box-shadow: -4px 0 12px rgba(0, 0, 0, 0.3);
    }

    .chat-panel.open {
      transform: translateX(0);
    }

    .chat-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px;
      background: #f5f5f5;
      border-bottom: 1px solid #e0e0e0;
    }

    .chat-header h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }

    .close-chat-btn {
      color: #666;
    }

    .chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .message {
      display: flex;
      flex-direction: column;
    }

    .message.own-message {
      align-items: flex-end;
    }

    .message.own-message .message-content {
      background: #1976d2;
      color: white;
    }

    .message-content {
      max-width: 80%;
      background: #f0f0f0;
      padding: 12px 16px;
      border-radius: 18px;
      word-wrap: break-word;
    }

    .message-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }

    .sender-name {
      font-size: 12px;
      font-weight: 500;
      opacity: 0.8;
    }

    .message-time {
      font-size: 11px;
      opacity: 0.6;
    }

    .message-text {
      font-size: 14px;
      line-height: 1.4;
    }

    .no-messages {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: #999;
      text-align: center;
    }

    .no-messages mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      margin-bottom: 16px;
      opacity: 0.5;
    }

    .chat-input {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 20px;
      background: #f5f5f5;
      border-top: 1px solid #e0e0e0;
    }

    .message-input {
      flex: 1;
    }

    .send-btn {
      width: 48px;
      height: 48px;
    }

    /* Responsive Design */
    @media (max-width: 768px) {
      .video-area {
        grid-template-columns: 1fr;
        grid-template-rows: 1fr 1fr;
      }

      .controls-bar {
        padding: 16px;
        gap: 12px;
      }

      .control-btn {
        width: 48px;
        height: 48px;
      }

      .chat-panel {
        width: 100%;
        height: 50%;
        top: auto;
        bottom: 0;
        transform: translateY(100%);
      }

      .chat-panel.open {
        transform: translateY(0);
      }
    }
  `]
})
export class VideoCallComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('localVideo', { static: false }) localVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo', { static: false }) remoteVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('chatMessages', { static: false }) chatMessagesRef!: ElementRef<HTMLDivElement>;

  isVideoEnabled = true;
  isAudioEnabled = true;
  isScreenSharing = false;
  isConnecting = false;
  showChat = false;
  unreadMessages = 0;
  messages: any[] = [];
  newMessage = '';
  callDuration = '00:00';
  hasRemoteVideo = true;
  isRemoteAudioEnabled = true;
  isRemoteVideoEnabled = true;
  private remoteStreamSubscription?: Subscription;
  private callStartTime?: Date;
  private callDurationInterval?: any;

  constructor(
    private webrtcService: WebRTCService,
    private socketService: SocketService,
    private router: Router
  ) {}

  ngOnInit() {
    console.log('🎥 VideoCallComponent ngOnInit - Component is being initialized');
    console.log('🎥 Current route:', window.location.href);
  }

  ngAfterViewInit() {
    console.log('🎥 VideoCallComponent ngAfterViewInit - video elements should be available now');
    console.log('🎥 Local video ref:', this.localVideoRef);
    console.log('🎥 Remote video ref:', this.remoteVideoRef);
    
    // Add a small delay to ensure video elements are fully rendered
    setTimeout(() => {
      this.initializeCall();
    }, 100);
  }

  ngOnDestroy() {
    if (this.remoteStreamSubscription) {
      this.remoteStreamSubscription.unsubscribe();
    }
    this.endCall();
  }

  private async initializeCall() {
    this.isConnecting = true;
    this.callStartTime = new Date();
    this.startCallDurationTimer();
    
    try {
      console.log('🎥 Initializing video call...');
      
      // Get call data from localStorage
      const callData = localStorage.getItem('callData');
      if (!callData) {
        throw new Error('No call data found');
      }
      
      const call = JSON.parse(callData);
      console.log('🎥 Call data loaded:', call);
      
      // Initialize local stream
      console.log('Requesting camera and microphone access...');
      const localStream = await this.webrtcService.initializeLocalStream();
      console.log('Local stream obtained:', localStream);
      
      if (this.localVideoRef) {
        this.localVideoRef.nativeElement.srcObject = localStream;
        console.log('✅ Local video element updated');
      } else {
        console.error('❌ Local video element not found');
      }
      
      // Set up remote stream handling (only once)
      this.setupRemoteStreamHandling();
      
      // Set up chat message handling
      this.setupChatHandling();
      
      // Join the room first
      console.log('🎥 Joining room:', call.roomId);
      this.socketService.socket?.emit('join-room', { roomId: call.roomId });
      
      // Wait a moment for room join, then start call
      setTimeout(async () => {
        console.log('🎥 Starting call after room join...');
        try {
          // Connect to the caller (the person who initiated the call)
          await this.webrtcService.startCall(call.roomId, [call.callerId]);
          console.log('✅ WebRTC call started successfully');
          
          // Additional fallback: try to trigger offer creation after a longer delay
          setTimeout(async () => {
            console.log('🎥 Fallback: Attempting to trigger offer creation...');
            await this.webrtcService.triggerOfferCreation();
          }, 2000);
        } catch (error) {
          console.error('❌ Failed to start WebRTC call:', error);
          this.isConnecting = false;
        }
      }, 1000);

      // Hide connecting state after 10 seconds regardless
      setTimeout(() => {
        if (this.isConnecting) {
          console.log('🎥 Hiding connecting state after timeout');
          this.isConnecting = false;
        }
      }, 10000);
      
      console.log('Call initialization completed, waiting for connection...');
    } catch (error) {
      console.error('Failed to initialize call:', error);
      this.isConnecting = false;
    }
  }

  private setupRemoteStreamHandling() {
    // Only set up the subscription once
    if (this.remoteStreamSubscription) {
      this.remoteStreamSubscription.unsubscribe();
    }
    
    this.remoteStreamSubscription = this.webrtcService.remoteStreams$.subscribe(remoteStreams => {
      console.log('Remote streams updated:', remoteStreams);
      const userIds = Object.keys(remoteStreams);
      if (userIds.length > 0) {
        const firstUserId = userIds[0];
        const remoteStream = remoteStreams[firstUserId];
        console.log('Setting remote stream for user:', firstUserId, remoteStream);
        if (this.remoteVideoRef && remoteStream) {
          this.remoteVideoRef.nativeElement.srcObject = remoteStream;
          this.hasRemoteVideo = true;
          this.isConnecting = false;
          console.log('✅ Remote video element updated');
        } else {
          console.error('❌ Remote video element not found or no remote stream');
        }
      } else {
        this.hasRemoteVideo = false;
        this.isConnecting = false;
      }
    });
  }

  private setupChatHandling() {
    // Get call data to determine the room ID
    const callData = localStorage.getItem('callData');
    if (callData) {
      const call = JSON.parse(callData);
      
      // Subscribe to messages for this room
      this.socketService.getMessagesForRoom(call.roomId).subscribe(roomMessages => {
        // Convert socket service messages to chat format
        this.messages = roomMessages.map(msg => ({
          id: msg.id,
          senderName: msg.sender?.username || 'Remote User',
          content: msg.content,
          timestamp: msg.timestamp,
          isOwn: msg.sender?.id === this.getCurrentUserId()
        }));
        
        this.scrollToBottom();
      });
    }

    // Also listen directly to socket events as fallback
    this.socketService.socket?.on('new-message', (message: any) => {
      console.log('📨 Direct socket: Received message:', message);
      
      const chatMessage = {
        id: message.id || Date.now().toString(),
        senderName: message.sender?.username || 'Remote User',
        content: message.content,
        timestamp: new Date(message.createdAt || Date.now()),
        isOwn: message.sender?.id === this.getCurrentUserId()
      };
      
      // Only add if not already in messages
      const existingMessage = this.messages.find(m => m.id === chatMessage.id);
      if (!existingMessage) {
        this.messages.push(chatMessage);
        this.scrollToBottom();
        
        // Increment unread count if chat is not open
        if (!this.showChat) {
          this.unreadMessages++;
        }
      }
    });
  }

  private getCurrentUserId(): string {
    // Get current user ID from auth service or localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      return user.id;
    }
    return '';
  }

  toggleVideo() {
    this.isVideoEnabled = !this.isVideoEnabled;
    this.webrtcService.toggleVideo();
  }

  toggleAudio() {
    this.isAudioEnabled = !this.isAudioEnabled;
    this.webrtcService.toggleAudio();
  }

  async toggleScreenShare() {
    this.isScreenSharing = !this.isScreenSharing;
    await this.webrtcService.toggleScreenShare();
  }

  toggleChat() {
    this.showChat = !this.showChat;
    if (this.showChat) {
      this.unreadMessages = 0;
    }
  }

  sendMessage() {
    if (this.newMessage.trim()) {
      const message = {
        id: Date.now().toString(),
        senderName: 'You',
        content: this.newMessage.trim(),
        timestamp: new Date(),
        isOwn: true
      };
      
      this.messages.push(message);
      this.newMessage = '';
      this.scrollToBottom();
      
      // Send message via socket
      const callData = localStorage.getItem('callData');
      if (callData) {
        const call = JSON.parse(callData);
        this.socketService.sendMessage(call.roomId, message.content, 'text', call.callerId);
        console.log('Sending message via socket:', message);
      }
    }
  }

  trackByMessageId(index: number, message: any): string {
    return message.id || index.toString();
  }

  formatTime(timestamp: Date): string {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  scrollToBottom() {
    setTimeout(() => {
      if (this.chatMessagesRef) {
        this.chatMessagesRef.nativeElement.scrollTop = this.chatMessagesRef.nativeElement.scrollHeight;
      }
    }, 100);
  }

  startCallDurationTimer() {
    this.callDurationInterval = setInterval(() => {
      if (this.callStartTime) {
        const now = new Date();
        const diff = now.getTime() - this.callStartTime.getTime();
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        this.callDuration = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      }
    }, 1000);
  }

  endCall() {
    this.webrtcService.endCall();
    
    // Stop call duration timer
    if (this.callDurationInterval) {
      clearInterval(this.callDurationInterval);
    }
    
    // Clean up video elements
    if (this.localVideoRef) {
      this.localVideoRef.nativeElement.srcObject = null;
    }
    if (this.remoteVideoRef) {
      this.remoteVideoRef.nativeElement.srcObject = null;
    }
    
    // Clear call data
    localStorage.removeItem('callData');
    
    // Navigate back to dashboard
    this.router.navigate(['/dashboard']);
  }
}