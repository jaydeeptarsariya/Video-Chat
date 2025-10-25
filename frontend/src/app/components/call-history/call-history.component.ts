import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Call } from '../../models/call.model';

@Component({
  selector: 'app-call-history',
  template: `
    <div class="call-history-container">
      <div class="history-header">
        <h4>Call History</h4>
      </div>
      
      <div class="calls-list">
        <div 
          *ngFor="let call of calls" 
          class="call-item"
          (click)="onCallSelected(call)">
          <div class="call-icon">
            {{ getCallIcon(call.type) }}
          </div>
          
          <div class="call-info">
            <div class="call-participants">
              <span *ngFor="let participant of call.participants; let last = last">
                {{ participant.firstName }} {{ participant.lastName }}<span *ngIf="!last">, </span>
              </span>
            </div>
            <div class="call-details">
              <span class="call-type">{{ call.type | titlecase }}</span>
              <span class="call-duration">{{ formatDuration(call.duration || 0) }}</span>
            </div>
            <div class="call-meta">
              <span class="call-status" [class]="'status-' + call.status">
                {{ call.status | titlecase }}
              </span>
              <span class="call-date">{{ formatDate(call.startedAt) }}</span>
            </div>
          </div>
          
          <button class="replay-btn" (click)="onReplayCall(call); $event.stopPropagation()">
            🔄
          </button>
        </div>
        
        <div *ngIf="calls.length === 0" class="empty-state">
          <div class="empty-icon">📞</div>
          <p>No call history yet</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .call-history-container {
      background: white;
      border-radius: 8px;
      overflow: hidden;
    }

    .history-header {
      padding: 15px;
      background: #f8f9fa;
      border-bottom: 1px solid #e0e0e0;
    }

    .history-header h4 {
      margin: 0;
      color: #333;
    }

    .calls-list {
      max-height: 400px;
      overflow-y: auto;
    }

    .call-item {
      display: flex;
      align-items: center;
      padding: 12px 15px;
      border-bottom: 1px solid #f0f0f0;
      cursor: pointer;
      transition: background 0.2s;
    }

    .call-item:hover {
      background: #f8f9fa;
    }

    .call-item:last-child {
      border-bottom: none;
    }

    .call-icon {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #e3f2fd;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      margin-right: 12px;
    }

    .call-info {
      flex: 1;
    }

    .call-participants {
      font-weight: 500;
      color: #333;
      margin-bottom: 4px;
    }

    .call-details {
      display: flex;
      gap: 8px;
      margin-bottom: 4px;
    }

    .call-type {
      font-size: 12px;
      color: #666;
      text-transform: capitalize;
    }

    .call-duration {
      font-size: 12px;
      color: #666;
    }

    .call-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }

    .call-status {
      padding: 2px 6px;
      border-radius: 10px;
      text-transform: uppercase;
      font-weight: 500;
    }

    .call-status.status-completed {
      background: #4caf50;
      color: white;
    }

    .call-status.status-missed {
      background: #f44336;
      color: white;
    }

    .call-status.status-failed {
      background: #ff9800;
      color: white;
    }

    .call-date {
      color: #999;
    }

    .replay-btn {
      background: #1976d2;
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

    .replay-btn:hover {
      background: #1565c0;
    }

    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: #666;
    }

    .empty-icon {
      font-size: 48px;
      margin-bottom: 16px;
    }

    .empty-state p {
      margin: 0;
      font-size: 14px;
    }
  `]
})
export class CallHistoryComponent {
  @Input() calls: Call[] = [];
  @Output() callSelected = new EventEmitter<Call>();
  @Output() replayCall = new EventEmitter<Call>();

  getCallIcon(type: string): string {
    switch (type) {
      case 'video': return '📹';
      case 'audio': return '🎤';
      case 'screen': return '🖥️';
      default: return '📞';
    }
  }

  formatDuration(duration: number): string {
    if (duration < 60) return `${duration}s`;
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  formatDate(date: Date): string {
    const now = new Date();
    const callDate = new Date(date);
    const diff = now.getTime() - callDate.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    
    return callDate.toLocaleDateString();
  }

  onCallSelected(call: Call) {
    this.callSelected.emit(call);
  }

  onReplayCall(call: Call) {
    this.replayCall.emit(call);
  }
}