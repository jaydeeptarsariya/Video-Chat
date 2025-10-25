import { Component, Input, Output, EventEmitter } from '@angular/core';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-user-list',
  template: `
    <div class="user-list-container">
      <div class="list-header">
        <h4>Users</h4>
      </div>
      
      <div class="users-list">
        <div 
          *ngFor="let user of users" 
          class="user-item"
          (click)="onUserSelected(user)">
          <div class="user-avatar">
            {{ getInitials(user.firstName, user.lastName) }}
          </div>
          
          <div class="user-info">
            <div class="user-name">{{ user.firstName }} {{ user.lastName }}</div>
            <div class="user-username">{{ user.username }}</div>
            <div class="user-status">
              <span class="status-indicator" [class]="'status-' + user.status"></span>
              {{ user.status }}
              <span *ngIf="user.status !== 'online'" class="last-seen">
                - {{ formatLastSeen(user.lastSeen) }}
              </span>
            </div>
          </div>
          
          <button 
            class="call-btn" 
            (click)="onStartCall(user); $event.stopPropagation()">
            📞
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .user-list-container {
      background: white;
      border-radius: 8px;
      overflow: hidden;
    }

    .list-header {
      padding: 15px;
      background: #f8f9fa;
      border-bottom: 1px solid #e0e0e0;
    }

    .list-header h4 {
      margin: 0;
      color: #333;
    }

    .users-list {
      max-height: 400px;
      overflow-y: auto;
    }

    .user-item {
      display: flex;
      align-items: center;
      padding: 12px 15px;
      border-bottom: 1px solid #f0f0f0;
      cursor: pointer;
      transition: background 0.2s;
    }

    .user-item:hover {
      background: #f8f9fa;
    }

    .user-item:last-child {
      border-bottom: none;
    }

    .user-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #1976d2;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 14px;
      margin-right: 12px;
    }

    .user-info {
      flex: 1;
    }

    .user-name {
      font-weight: 500;
      color: #333;
      margin-bottom: 2px;
    }

    .user-username {
      font-size: 12px;
      color: #666;
      margin-bottom: 4px;
    }

    .user-status {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #666;
    }

    .status-indicator {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .status-indicator.status-online {
      background: #4caf50;
    }

    .status-indicator.status-offline {
      background: #ccc;
    }

    .status-indicator.status-away {
      background: #ff9800;
    }

    .last-seen {
      font-size: 11px;
      color: #999;
    }

    .call-btn {
      background: #4caf50;
      color: white;
      border: none;
      border-radius: 50%;
      width: 32px;
      height: 32px;
      cursor: pointer;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .call-btn:hover {
      background: #45a049;
    }
  `]
})
export class UserListComponent {
  @Input() users: User[] = [];
  @Output() userSelected = new EventEmitter<User>();
  @Output() startCall = new EventEmitter<User>();

  getInitials(firstName: string, lastName: string): string {
    return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
  }

  formatLastSeen(lastSeen: Date): string {
    const now = new Date();
    const diff = now.getTime() - new Date(lastSeen).getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  onUserSelected(user: User) {
    this.userSelected.emit(user);
  }

  onStartCall(user: User) {
    this.startCall.emit(user);
  }
}