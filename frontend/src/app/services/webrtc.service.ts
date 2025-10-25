import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SocketService } from './socket.service';

@Injectable({
  providedIn: 'root'
})
export class WebRTCService {
  private localStream: MediaStream | null = null;
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private remoteStreamsSubject = new BehaviorSubject<{ [userId: string]: MediaStream }>({});
  private isCallActiveSubject = new BehaviorSubject<boolean>(false);
  private currentRoomId: string = '';
  private iceCandidateQueue: Map<string, RTCIceCandidateInit[]> = new Map();

  public remoteStreams$ = this.remoteStreamsSubject.asObservable();
  public isCallActive$ = this.isCallActiveSubject.asObservable();

  constructor(private socketService: SocketService) {
    this.setupSocketListeners();
  }

  private setupSocketListeners() {
    this.socketService.socket?.on('offer', async (data: { 
      offer: RTCSessionDescriptionInit; 
      roomId: string; 
      fromUserId: string; 
      fromUser: any 
    }) => {
      await this.handleOffer(data.offer, data.fromUserId, data.roomId);
    });

    this.socketService.socket?.on('answer', async (data: { 
      answer: RTCSessionDescriptionInit; 
      roomId: string; 
      fromUserId: string; 
      fromUser: any 
    }) => {
      await this.handleAnswer(data.answer, data.fromUserId);
    });

    this.socketService.socket?.on('ice-candidate', async (data: { 
      candidate: RTCIceCandidateInit; 
      roomId: string; 
      fromUserId: string 
    }) => {
      await this.handleIceCandidate(data.candidate, data.fromUserId);
    });

    // Listen for user joining room
    this.socketService.socket?.on('user-joined', (data: { userId: string; socketId: string }) => {
      console.log('📡 WebRTC: User joined room:', data.userId);
      // If we have a current room and peer connections, we can start creating offers
      if (this.currentRoomId && this.peerConnections.size > 0) {
        console.log('📡 WebRTC: Both users in room, starting offer creation...');
        // Small delay to ensure both users are ready
        setTimeout(() => {
          this.createOffersForRoom(this.currentRoomId);
        }, 1000);
      }
    });
  }

  async initializeLocalStream(): Promise<MediaStream> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      return this.localStream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      throw error;
    }
  }

  async startCall(roomId: string, targetUserIds: string[]): Promise<void> {
    try {
      console.log('🚀 WebRTC: Starting call with roomId:', roomId, 'targetUsers:', targetUserIds);
      
      // Store current room ID
      this.currentRoomId = roomId;
      
      if (!this.localStream) {
        console.log('🚀 WebRTC: Initializing local stream...');
        await this.initializeLocalStream();
      }

      this.isCallActiveSubject.next(true);
      console.log('🚀 WebRTC: Call marked as active');

      // Create peer connections for each target user
      for (const userId of targetUserIds) {
        console.log('🚀 WebRTC: Creating peer connection for user:', userId);
        await this.createPeerConnection(userId, roomId);
      }
      
      console.log('✅ WebRTC: Call started successfully');
    } catch (error) {
      console.error('❌ WebRTC: Error starting call:', error);
      throw error;
    }
  }

  async joinCall(roomId: string, targetUserIds: string[]): Promise<void> {
    try {
      if (!this.localStream) {
        await this.initializeLocalStream();
      }

      this.isCallActiveSubject.next(true);

      // Create peer connections for each target user
      for (const userId of targetUserIds) {
        await this.createPeerConnection(userId, roomId);
      }
    } catch (error) {
      console.error('Error joining call:', error);
      throw error;
    }
  }

  async endCall(): Promise<void> {
    try {
      console.log('🛑 WebRTC: Ending call...');
      
      // Close all peer connections
      for (const [userId, peerConnection] of this.peerConnections) {
        console.log(`🛑 WebRTC: Closing connection for user: ${userId}`);
        peerConnection.close();
      }
      this.peerConnections.clear();

      // Clear ICE candidate queue
      this.iceCandidateQueue.clear();

      // Stop local stream
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => track.stop());
        this.localStream = null;
      }

      // Clear remote streams
      this.remoteStreamsSubject.next({});
      this.isCallActiveSubject.next(false);
      this.currentRoomId = '';
      
      console.log('✅ WebRTC: Call ended successfully');
    } catch (error) {
      console.error('Error ending call:', error);
    }
  }

  private async createPeerConnection(userId: string, roomId: string): Promise<RTCPeerConnection> {
    // Check if peer connection already exists and is still valid
    const existingConnection = this.peerConnections.get(userId);
    if (existingConnection && existingConnection.connectionState !== 'closed') {
      console.log('📡 WebRTC: Reusing existing peer connection for user:', userId);
      return existingConnection;
    }

    console.log('📡 WebRTC: Creating new peer connection for user:', userId);
    const configuration: RTCConfiguration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };

    const peerConnection = new RTCPeerConnection(configuration);
    this.peerConnections.set(userId, peerConnection);

    // Add local stream to peer connection
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream!);
      });
    }

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      const remoteStream = event.streams[0];
      const currentRemoteStreams = this.remoteStreamsSubject.value;
      this.remoteStreamsSubject.next({
        ...currentRemoteStreams,
        [userId]: remoteStream
      });
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.socketService.sendIceCandidate(event.candidate, roomId, userId);
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      console.log(`Connection state with ${userId}:`, peerConnection.connectionState);
    };

    return peerConnection;
  }

  private async handleOffer(offer: RTCSessionDescriptionInit, fromUserId: string, roomId: string): Promise<void> {
    try {
      console.log('📡 WebRTC: Handling offer from user:', fromUserId, 'in room:', roomId);
      
      // Check if peer connection exists, if not create one
      let peerConnection = this.peerConnections.get(fromUserId);
      if (!peerConnection) {
        console.log('📡 WebRTC: Creating peer connection for user:', fromUserId);
        peerConnection = await this.createPeerConnection(fromUserId, roomId);
      }

      // Check if we can set the remote description
      if (peerConnection.signalingState === 'stable' || peerConnection.signalingState === 'have-remote-offer') {
        await peerConnection.setRemoteDescription(offer);
        console.log('📡 WebRTC: Created answer for user:', fromUserId);
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        // Process any queued ICE candidates
        await this.processQueuedIceCandidates(fromUserId);

        // Send answer back to the caller
        this.socketService.sendAnswer(answer, roomId, fromUserId);
      } else {
        console.warn('⚠️ WebRTC: Cannot set remote offer, signaling state is:', peerConnection.signalingState);
      }
    } catch (error) {
      console.error('❌ Error handling offer:', error);
    }
  }

  private async handleAnswer(answer: RTCSessionDescriptionInit, fromUserId: string): Promise<void> {
    try {
      console.log('📡 WebRTC: Handling answer from user:', fromUserId);
      const peerConnection = this.peerConnections.get(fromUserId);
      if (!peerConnection) {
        console.error('❌ No peer connection found for user:', fromUserId);
        return;
      }

      // Check if we can set the remote description
      if (peerConnection.signalingState === 'have-local-offer' || peerConnection.signalingState === 'have-remote-pranswer') {
        await peerConnection.setRemoteDescription(answer);
        console.log('✅ WebRTC: Answer processed for user:', fromUserId);
        
        // Process any queued ICE candidates
        await this.processQueuedIceCandidates(fromUserId);
      } else {
        console.warn('⚠️ WebRTC: Cannot set remote answer, signaling state is:', peerConnection.signalingState);
      }
    } catch (error) {
      console.error('❌ Error handling answer:', error);
    }
  }

  private async handleIceCandidate(candidate: RTCIceCandidateInit, fromUserId: string): Promise<void> {
    try {
      console.log('📡 WebRTC: Handling ICE candidate from user:', fromUserId);
      const peerConnection = this.peerConnections.get(fromUserId);
      if (!peerConnection) {
        console.error('❌ No peer connection found for user:', fromUserId);
        return;
      }

      // Check if remote description is set
      if (peerConnection.remoteDescription) {
        await peerConnection.addIceCandidate(candidate);
        console.log('✅ WebRTC: ICE candidate processed for user:', fromUserId);
      } else {
        // Queue the candidate until remote description is set
        console.log('📡 WebRTC: Queuing ICE candidate for user:', fromUserId);
        if (!this.iceCandidateQueue.has(fromUserId)) {
          this.iceCandidateQueue.set(fromUserId, []);
        }
        this.iceCandidateQueue.get(fromUserId)!.push(candidate);
      }
    } catch (error) {
      console.error('❌ Error handling ICE candidate:', error);
    }
  }

  private async processQueuedIceCandidates(userId: string): Promise<void> {
    try {
      const peerConnection = this.peerConnections.get(userId);
      if (!peerConnection) {
        console.error('❌ No peer connection found for user:', userId);
        return;
      }

      const queuedCandidates = this.iceCandidateQueue.get(userId);
      if (queuedCandidates && queuedCandidates.length > 0) {
        console.log(`📡 WebRTC: Processing ${queuedCandidates.length} queued ICE candidates for user:`, userId);
        
        for (const candidate of queuedCandidates) {
          try {
            await peerConnection.addIceCandidate(candidate);
            console.log('✅ WebRTC: Queued ICE candidate processed for user:', userId);
          } catch (error) {
            console.error('❌ Error processing queued ICE candidate:', error);
          }
        }
        
        // Clear the queue
        this.iceCandidateQueue.delete(userId);
      }
    } catch (error) {
      console.error('❌ Error processing queued ICE candidates:', error);
    }
  }

  async createOffer(userId: string, roomId: string): Promise<void> {
    try {
      const peerConnection = this.peerConnections.get(userId);
      if (!peerConnection) {
        console.error('No peer connection found for user:', userId);
        return;
      }

      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      this.socketService.sendOffer(offer, roomId, userId);
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  }

  // Public method to manually trigger offer creation
  async triggerOfferCreation(): Promise<void> {
    if (this.currentRoomId && this.peerConnections.size > 0) {
      console.log('🚀 WebRTC: Manually triggering offer creation...');
      await this.createOffersForRoom(this.currentRoomId);
    } else {
      console.warn('⚠️ WebRTC: Cannot trigger offer creation - no room or peer connections');
    }
  }

  private async createOffersForRoom(roomId: string): Promise<void> {
    try {
      console.log('🚀 WebRTC: Creating offers for all users in room:', roomId);
      for (const [userId, peerConnection] of this.peerConnections) {
        console.log('🚀 WebRTC: Creating offer for user:', userId);
        await this.createOffer(userId, roomId);
      }
    } catch (error) {
      console.error('❌ Error creating offers for room:', error);
    }
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  getRemoteStreams(): Observable<{ [userId: string]: MediaStream }> {
    return this.remoteStreams$;
  }

  isCallActive(): boolean {
    return this.isCallActiveSubject.value;
  }

  async toggleVideo(): Promise<void> {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  }

  async toggleAudio(): Promise<void> {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
      }
    }
  }

  async toggleScreenShare(): Promise<void> {
    try {
      if (this.localStream) {
        // Stop current screen share
        this.localStream.getTracks().forEach(track => track.stop());
        await this.initializeLocalStream();
      } else {
        // Start screen share
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        
        // Replace video track in all peer connections
        for (const [userId, peerConnection] of this.peerConnections) {
          const sender = peerConnection.getSenders().find(s => s.track?.kind === 'video');
          if (sender && screenStream.getVideoTracks()[0]) {
            await sender.replaceTrack(screenStream.getVideoTracks()[0]);
          }
        }
        
        this.localStream = screenStream;
      }
    } catch (error) {
      console.error('Error toggling screen share:', error);
    }
  }
}


