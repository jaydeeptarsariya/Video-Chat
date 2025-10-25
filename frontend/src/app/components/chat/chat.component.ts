import { Component, Input, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Message } from '../../models/message.model';

@Component({
  selector: 'app-chat',
  template: `
    <div class="chat-container">
      <div class="chat-header">
        <h4>Chat</h4>
      </div>
      
      <div class="messages-container">
        <div *ngFor="let message of messages" class="message" [class.own-message]="isOwnMessage(message)">
          <div class="message-content">
            <div class="message-text">{{ message.content }}</div>
            <div class="message-meta">
              <span class="sender">{{ message.sender.username }}</span>
              <span class="timestamp">{{ formatTime(message.timestamp) }}</span>
              <span *ngIf="isMessageRead(message)" class="read-status">✓✓</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="message-input">
        <input 
          type="text" 
          [formControl]="messageControl"
          placeholder="Type a message..."
          (keydown.enter)="onEnterKey($event)">
        <button (click)="sendMessage()" class="send-btn">Send</button>
      </div>
    </div>
  `,
  styles: [`
    .chat-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: white;
    }

    .chat-header {
      padding: 15px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
    }

    .chat-header h4 {
      margin: 0;
      color: #333;
    }

    .messages-container {
      flex: 1;
      padding: 15px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .message {
      display: flex;
      margin-bottom: 10px;
    }

    .message.own-message {
      justify-content: flex-end;
    }

    .message-content {
      max-width: 70%;
      padding: 10px 15px;
      border-radius: 18px;
      background: #e3f2fd;
    }

    .own-message .message-content {
      background: #1976d2;
      color: white;
    }

    .message-text {
      margin-bottom: 5px;
      word-wrap: break-word;
    }

    .message-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      opacity: 0.7;
    }

    .sender {
      font-weight: bold;
    }

    .timestamp {
      color: #666;
    }

    .read-status {
      color: #4caf50;
    }

    .message-input {
      padding: 15px;
      border-top: 1px solid #e0e0e0;
      display: flex;
      gap: 10px;
    }

    .message-input input {
      flex: 1;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 20px;
      outline: none;
    }

    .message-input input:focus {
      border-color: #1976d2;
    }

    .send-btn {
      padding: 10px 20px;
      background: #1976d2;
      color: white;
      border: none;
      border-radius: 20px;
      cursor: pointer;
    }

    .send-btn:hover {
      background: #1565c0;
    }
  `]
})
export class ChatComponent implements OnInit {
  @Input() roomId: string = '';
  @Input() messages: Message[] = [];
  
  messageControl = new FormControl('');

  constructor() {}

  ngOnInit() {
    // Initialize chat functionality
  }

  sendMessage() {
    const content = this.messageControl.value?.trim();
    if (content) {
      // In a real app, you'd send the message via socket
      console.log('Sending message:', content);
      this.messageControl.setValue('');
    }
  }

  onEnterKey(event: any) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  isOwnMessage(message: Message): boolean {
    // For now, we'll use a simple check - in a real app, you'd get this from auth service
    return false; // This would be properly implemented with user authentication
  }

  isMessageRead(message: Message): boolean {
    // Simple implementation - in a real app, you'd track read status
    return message.readBy.length > 1;
  }

  formatTime(timestamp: Date): string {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}