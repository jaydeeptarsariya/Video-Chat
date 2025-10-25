import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SocketService } from '../../services/socket.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-dashboard',
  template: `
    <div class="chat-container">
      <!-- Left Sidebar -->
      <div class="sidebar">
        <!-- Header -->
        <div class="sidebar-header">
          <div class="user-info-header">
            <div class="user-avatar-small">
              {{ getInitials(currentUser?.firstName, currentUser?.lastName) }}
            </div>
            <div class="user-details-header">
              <span class="user-name-header">{{ currentUser?.firstName }} {{ currentUser?.lastName }}</span>
              <span class="user-status-header">Online</span>
            </div>
          </div>
          <button mat-icon-button (click)="logout()" matTooltip="Logout" class="logout-btn">
            <mat-icon>logout</mat-icon>
          </button>
        </div>


        <!-- Search -->
        <div class="search-section">
          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Search users...</mat-label>
            <input matInput [(ngModel)]="searchQuery" (input)="onSearch()">
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
        </div>

        <!-- Users List -->
        <div class="users-section">
          <div class="section-title">
            <span>Active Users ({{ filteredUsers.length }})</span>
            <button mat-icon-button (click)="refreshUsers()" matTooltip="Refresh">
              <mat-icon>refresh</mat-icon>
            </button>
          </div>
          
          <div class="users-list">
            <div 
              *ngFor="let user of filteredUsers; trackBy: trackByUserId" 
              class="user-item"
              [class.selected]="selectedUser?.id === user.id"
              [class.calling]="isCalling && selectedUser?.id === user.id"
              (click)="onUserSelected(user)">
              
              <div class="user-avatar-small">
                {{ getInitials(user.firstName, user.lastName) }}
              </div>
              
              <div class="user-details">
                <div class="user-name">{{ user.firstName }} {{ user.lastName }}</div>
                <div class="user-username">{{ user.username }}</div>
              </div>
              
              <div class="user-actions">
                <div class="status-indicator" [class]="'status-' + user.status"></div>
                <button 
                  mat-icon-button 
                  [disabled]="isCalling"
                  (click)="onStartCall(user); $event.stopPropagation()" 
                  matTooltip="Start video call"
                  class="call-btn">
                  <mat-icon>{{ isCalling && selectedUser?.id === user.id ? 'schedule' : 'videocam' }}</mat-icon>
                </button>
              </div>
            </div>
            
            <div *ngIf="filteredUsers.length === 0" class="no-users">
              <mat-icon>people_outline</mat-icon>
              <span>No other users online</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Content -->
      <div class="main-content">
        <div class="welcome-screen">
          <div class="welcome-icon">
            <mat-icon>video_call</mat-icon>
          </div>
          <h1>Welcome to VideoChat</h1>
          <p>Select a user from the sidebar to start a video call</p>
        </div>
      </div>
    </div>

    <!-- Incoming Call Modal -->
    <div *ngIf="showIncomingCallModal" class="incoming-call-modal">
      <div class="modal-content">
        <div class="caller-info">
          <div class="caller-avatar">
            {{ getInitials(incomingCall?.callerName?.split(' ')[0], incomingCall?.callerName?.split(' ')[1]) }}
          </div>
          <h2>{{ incomingCall?.callerName || 'Unknown Caller' }}</h2>
          <p>Incoming {{ incomingCall?.type || 'video' }} call</p>
        </div>
        <div class="call-actions">
          <button mat-fab color="warn" (click)="declineCall()">
            <mat-icon>call_end</mat-icon>
          </button>
          <button mat-fab color="primary" (click)="acceptCall()">
            <mat-icon>call</mat-icon>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* Component-specific styles only */
  `]
})
export class DashboardComponent implements OnInit {
  currentUser: User | null = null;
  users: User[] = [];
  filteredUsers: User[] = [];
  searchQuery = '';
  selectedUser: User | null = null;
  isCalling = false;
  
  // Incoming call properties
  incomingCall: any = null;
  showIncomingCallModal = false;

  constructor(
    private authService: AuthService,
    private socketService: SocketService,
    private router: Router
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadUsers();
    
    // Wait for socket to be connected before setting up listeners
    this.socketService.connected$.subscribe(connected => {
      if (connected) {
        console.log('Socket connected, setting up listeners...');
        this.setupSocketListeners();
      }
    });
  }

  private loadUsers() {
    console.log('🔄 Loading users...');
    this.authService.getUsers().subscribe({
      next: (response) => {
        console.log('✅ Users loaded successfully:', response);
        this.users = response.users;
        this.filteredUsers = [...this.users];
        console.log('📋 Users array:', this.users);
        console.log('🔍 Filtered users:', this.filteredUsers);
      },
      error: (error) => {
        console.error('❌ Failed to load users:', error);
        console.error('❌ Error details:', error);
        
        // Add some sample users for testing if API fails
        const now = new Date();
        this.users = [
          {
            id: '1',
            username: 'john.doe',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com',
            status: 'online',
            lastSeen: now,
            avatar: undefined,
            createdAt: now,
            updatedAt: now
          },
          {
            id: '2',
            username: 'jane.smith',
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'jane@example.com',
            status: 'online',
            lastSeen: now,
            avatar: undefined,
            createdAt: now,
            updatedAt: now
          },
          {
            id: '3',
            username: 'bob.wilson',
            firstName: 'Bob',
            lastName: 'Wilson',
            email: 'bob@example.com',
            status: 'away',
            lastSeen: new Date(Date.now() - 300000), // 5 minutes ago
            avatar: undefined,
            createdAt: now,
            updatedAt: now
          }
        ];
        this.filteredUsers = [...this.users];
        console.log('📋 Using sample users:', this.users);
      }
    });
  }

  private setupSocketListeners() {
    this.socketService.users$.subscribe(users => {
      this.users = users;
      this.filteredUsers = [...users];
    });

    // Check if socket is available
    if (!this.socketService.socket) {
      console.error('Socket not available for incoming call listeners');
      return;
    }

    console.log('Setting up socket listeners for incoming calls...');

    // Listen for incoming calls
    this.socketService.socket.on('incoming-call', (data: any) => {
      console.log('🎉 INCOMING CALL RECEIVED:', data);
      console.log('🎉 Incoming call data structure:', JSON.stringify(data, null, 2));
      this.incomingCall = data;
      this.showIncomingCallModal = true;
      
      // Play notification sound (optional)
      this.playNotificationSound();
    });

    // Listen for call ended
    this.socketService.socket.on('call-ended', (data: any) => {
      console.log('Call ended:', data);
      this.hideIncomingCallModal();
    });

    // Listen for call accepted
    this.socketService.socket.on('call-accepted', (data: any) => {
      console.log('Call accepted:', data);
    });

    // Listen for call declined
    this.socketService.socket.on('call-declined', (data: any) => {
      console.log('Call declined:', data);
    });
  }

  getInitials(firstName?: string, lastName?: string): string {
    if (!firstName || !lastName) return '?';
    return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
  }

  trackByUserId(index: number, user: User): string {
    return user.id;
  }

  onSearch() {
    if (!this.searchQuery.trim()) {
      this.filteredUsers = [...this.users];
      return;
    }

    // Use API search if available, otherwise filter locally
    this.authService.getUsers().subscribe({
      next: (response) => {
        this.users = response.users;
        this.filteredUsers = this.users.filter(user =>
          user.firstName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          user.lastName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          user.username.toLowerCase().includes(this.searchQuery.toLowerCase())
        );
      },
      error: (error) => {
        console.error('Search failed:', error);
        // Fallback to local filtering
        this.filteredUsers = this.users.filter(user =>
          user.firstName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          user.lastName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          user.username.toLowerCase().includes(this.searchQuery.toLowerCase())
        );
      }
    });
  }

  refreshUsers() {
    this.loadUsers();
  }

  onUserSelected(user: User) {
    console.log('Selected user:', user);
    this.selectedUser = user;
    // Navigate to video call with the selected user
    this.startVideoCall(user);
  }

  onStartCall(user: User) {
    console.log('Starting call with:', user);
    this.selectedUser = user;
    this.startVideoCall(user);
  }

  private startVideoCall(user: User) {
    if (!this.currentUser) {
      console.error('No current user found');
      return;
    }

    this.isCalling = true;

    // Generate a unique room ID for the call
    const roomId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Store call information in localStorage for the video call component
    const callData = {
      roomId: roomId,
      callerId: this.currentUser.id,
      receiverId: user.id,
      receiverName: `${user.firstName} ${user.lastName}`,
      receiverUsername: user.username,
      type: 'video'
    };
    
    localStorage.setItem('callData', JSON.stringify(callData));
    
    // Notify the other user about the incoming call via socket
    console.log('📞 Sending start-call event to:', user.id, 'with roomId:', roomId);
    this.socketService.socket?.emit('start-call', {
      receiverId: user.id,
      type: 'video',
      roomId: roomId  // Send the room ID we created
    });
    
    // Navigate to video call component after a short delay
    setTimeout(() => {
      this.router.navigate(['/call', roomId]);
    }, 1000);
  }

  // Incoming call methods
  acceptCall() {
    console.log('🎯 ACCEPT CALL BUTTON CLICKED');
    console.log('🎯 Current incoming call data:', this.incomingCall);
    console.log('🎯 Show modal flag:', this.showIncomingCallModal);
    
    if (!this.incomingCall) {
      console.error('❌ No incoming call data available');
      return;
    }
    
    console.log('✅ Accepting call:', this.incomingCall);
    console.log('✅ Incoming call properties:', {
      callId: this.incomingCall.callId,
      roomId: this.incomingCall.roomId,
      callerId: this.incomingCall.callerId,
      callerName: this.incomingCall.callerName,
      type: this.incomingCall.type
    });
    
    // Store call data for the video call component
    const callData = {
      roomId: this.incomingCall.roomId,
      callerId: this.incomingCall.callerId,
      receiverId: this.currentUser?.id,
      receiverName: this.currentUser?.firstName + ' ' + this.currentUser?.lastName,
      receiverUsername: this.currentUser?.username,
      type: this.incomingCall.type
    };
    
    console.log('✅ Storing call data:', callData);
    localStorage.setItem('callData', JSON.stringify(callData));
    
    // Notify the caller that the call was accepted
    console.log('✅ Notifying caller of acceptance');
    this.socketService.socket?.emit('call-accepted', {
      callId: this.incomingCall.callId,
      roomId: this.incomingCall.roomId
    });
    
    // Store roomId before hiding modal
    const roomId = this.incomingCall.roomId;
    
    // Hide the modal and navigate to video call
    this.hideIncomingCallModal();
    console.log('🎥 Navigating to video call with roomId:', roomId);
    console.log('🎥 Current URL before navigation:', this.router.url);
    
    this.router.navigate(['/call', roomId]).then(success => {
      console.log('🎥 Navigation result:', success);
      console.log('🎥 Current URL after navigation:', this.router.url);
    }).catch(error => {
      console.error('🎥 Navigation error:', error);
    });
  }

  declineCall() {
    if (!this.incomingCall) return;
    
    console.log('Declining call:', this.incomingCall);
    
    // Notify the caller that the call was declined
    this.socketService.socket?.emit('call-declined', {
      callId: this.incomingCall.callId,
      roomId: this.incomingCall.roomId
    });
    
    this.hideIncomingCallModal();
  }

  hideIncomingCallModal() {
    this.showIncomingCallModal = false;
    this.incomingCall = null;
  }

  playNotificationSound() {
    // Simple notification sound using Web Audio API
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('Could not play notification sound:', error);
    }
  }

  testVideoCall() {
    console.log('🧪 Testing video call navigation...');
    
    // Create test call data
    const testCallData = {
      roomId: 'test_room_123',
      callerId: 'test_caller',
      receiverId: this.currentUser?.id || 'test_receiver',
      receiverName: 'Test User',
      receiverUsername: 'test_user',
      type: 'video'
    };
    
    localStorage.setItem('callData', JSON.stringify(testCallData));
    
    console.log('🧪 Navigating to test video call...');
    this.router.navigate(['/call', 'test_room_123']).then(success => {
      console.log('🧪 Test navigation result:', success);
    }).catch(error => {
      console.error('🧪 Test navigation error:', error);
    });
  }

  testIncomingCall() {
    console.log('🧪 Testing incoming call modal...');

    // Generate a consistent room ID for testing
    const testRoomId = `test_room_${Date.now()}`;

    // Simulate incoming call data
    this.incomingCall = {
      callId: 'test_call_123',
      callerId: 'test_caller_id',
      callerName: 'Test Caller',
      roomId: testRoomId,
      type: 'video'
    };

    this.showIncomingCallModal = true;

    console.log('🧪 Incoming call modal should now be visible');
    console.log('🧪 Incoming call data:', this.incomingCall);
    console.log('🧪 Test room ID:', testRoomId);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  editProfile() {
    // TODO: Implement profile editing
    console.log('Edit profile clicked');
  }
}