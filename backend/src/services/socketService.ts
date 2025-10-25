import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { Message } from '../entities/Message';
import { Call } from '../entities/Call';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  user?: any;
}

// Store active users and their socket connections
const activeUsers = new Map<string, string>(); // userId -> socketId
const userRooms = new Map<string, string>(); // socketId -> roomId

export const socketHandler = (io: Server, socket: AuthenticatedSocket) => {
  console.log('New socket connection:', socket.id);

  // Authenticate socket connection
  socket.on('authenticate', async (data: { token: string }) => {
    try {
      const decoded = jwt.verify(data.token, process.env.JWT_SECRET!) as { userId: string };
      const userRepository = AppDataSource.getRepository(User);
      const user = await userRepository.findOne({
        where: { id: decoded.userId },
        select: ['id', 'username', 'email', 'firstName', 'lastName', 'avatar', 'status', 'lastSeen', 'createdAt', 'updatedAt']
      });
      
      if (!user) {
        socket.emit('auth_error', { message: 'User not found' });
        return;
      }

      socket.userId = user.id;
      socket.user = user;
      
      // Update user status to online
      user.status = 'online';
      user.lastSeen = new Date();
      await userRepository.save(user);

      // Store active user
      activeUsers.set(user.id, socket.id);

      // Notify other users about this user coming online
      socket.broadcast.emit('user_status_changed', {
        userId: user.id,
        status: 'online',
        lastSeen: user.lastSeen
      });

      socket.emit('authenticated', { 
        message: 'Authentication successful',
        user: {
          id: user.id,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          avatar: user.avatar,
          status: user.status
        }
      });

      console.log(`User ${user.username} authenticated with socket ${socket.id}`);
    } catch (error) {
      console.error('Socket authentication error:', error);
      socket.emit('auth_error', { message: 'Invalid token' });
    }
  });

  // Join a room (for video calls)
  socket.on('join-room', async (data: { roomId: string }) => {
    try {
      if (!socket.userId) {
        socket.emit('error', { message: 'Not authenticated' });
        return;
      }

      const { roomId } = data;
      socket.join(roomId);
      userRooms.set(socket.id, roomId);

      // Notify others in the room
      socket.to(roomId).emit('user-joined', {
        userId: socket.userId,
        socketId: socket.id
      });

      console.log(`User ${socket.userId} joined room ${roomId}`);
    } catch (error) {
      console.error('Join room error:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // Leave a room
  socket.on('leave-room', (data: { roomId: string }) => {
    try {
      const { roomId } = data;
      socket.leave(roomId);
      userRooms.delete(socket.id);

      // Notify others in the room
      socket.to(roomId).emit('user-left', {
        userId: socket.userId,
        socketId: socket.id
      });

      console.log(`User ${socket.userId} left room ${roomId}`);
    } catch (error) {
      console.error('Leave room error:', error);
    }
  });

  // WebRTC signaling - Offer
  socket.on('offer', (data: { roomId: string; offer: any; targetUserId: string }) => {
    try {
      const { roomId, offer, targetUserId } = data;
      
      // Find target user's socket
      const targetSocketId = activeUsers.get(targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('offer', {
          offer,
          fromUserId: socket.userId,
          roomId
        });
      }
    } catch (error) {
      console.error('Offer error:', error);
    }
  });

  // WebRTC signaling - Answer
  socket.on('answer', (data: { roomId: string; answer: any; targetUserId: string }) => {
    try {
      const { roomId, answer, targetUserId } = data;
      
      // Find target user's socket
      const targetSocketId = activeUsers.get(targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('answer', {
          answer,
          fromUserId: socket.userId,
          roomId
        });
      }
    } catch (error) {
      console.error('Answer error:', error);
    }
  });

  // WebRTC signaling - ICE Candidate
  socket.on('ice-candidate', (data: { roomId: string; candidate: any; targetUserId: string }) => {
    try {
      const { roomId, candidate, targetUserId } = data;
      
      // Find target user's socket
      const targetSocketId = activeUsers.get(targetUserId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('ice-candidate', {
          candidate,
          fromUserId: socket.userId,
          roomId
        });
      }
    } catch (error) {
      console.error('ICE candidate error:', error);
    }
  });

  // Send message
  socket.on('send-message', async (data: { roomId: string; content: string; receiverId: string; type?: string }) => {
    try {
      if (!socket.userId) {
        socket.emit('error', { message: 'Not authenticated' });
        return;
      }

      const { roomId, content, receiverId, type = 'text' } = data;

      // Save message to database
      const messageRepository = AppDataSource.getRepository(Message);
      const message = messageRepository.create({
        senderId: socket.userId,
        receiverId,
        roomId,
        content,
        type: type as 'text' | 'image' | 'file' | 'video' | 'audio'
      });

      const savedMessage = await messageRepository.save(message);

      // Get sender information
      const userRepository = AppDataSource.getRepository(User);
      const sender = await userRepository.findOne({
        where: { id: socket.userId },
        select: ['id', 'username', 'firstName', 'lastName']
      });

      // Emit to room
      io.to(roomId).emit('new-message', {
        id: savedMessage.id,
        senderId: savedMessage.senderId,
        receiverId: savedMessage.receiverId,
        roomId: savedMessage.roomId,
        content: savedMessage.content,
        type: savedMessage.type,
        createdAt: savedMessage.createdAt,
        sender: sender
      });

      console.log(`Message sent in room ${roomId} by user ${socket.userId}`);
    } catch (error) {
      console.error('Send message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Start call
  socket.on('start-call', async (data: { receiverId: string; type: string; roomId?: string }) => {
    try {
      console.log('📞 Received start-call event:', data);
      
      if (!socket.userId) {
        console.error('❌ User not authenticated for start-call');
        socket.emit('error', { message: 'Not authenticated' });
        return;
      }

      const { receiverId, type, roomId: providedRoomId } = data;
      // Use provided roomId or generate a new one
      const roomId = providedRoomId || `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      console.log('📞 Creating call with roomId:', roomId);

      // Create call record
      const callRepository = AppDataSource.getRepository(Call);
      const call = callRepository.create({
        callerId: socket.userId,
        receiverId,
        roomId,
        type: type as 'video' | 'audio'
      });

      const savedCall = await callRepository.save(call);
      console.log('📞 Call saved:', savedCall.id);

      // Get caller info for the notification
      const userRepository = AppDataSource.getRepository(User);
      const caller = await userRepository.findOne({
        where: { id: socket.userId },
        select: ['id', 'username', 'firstName', 'lastName']
      });

      // Notify receiver
      const receiverSocketId = activeUsers.get(receiverId);
      console.log('📞 Looking for receiver socket:', receiverId, 'found:', receiverSocketId);
      
      if (receiverSocketId) {
        const incomingCallData = {
          callId: savedCall.id,
          callerId: socket.userId,
          callerName: caller ? `${caller.firstName} ${caller.lastName}` : 'Unknown Caller',
          roomId: savedCall.roomId,
          type: savedCall.type
        };
        
        console.log('📞 Sending incoming-call to receiver:', incomingCallData);
        io.to(receiverSocketId).emit('incoming-call', incomingCallData);
      } else {
        console.error('❌ Receiver not found in active users:', receiverId);
        console.log('Active users:', Array.from(activeUsers.keys()));
      }

      socket.emit('call-started', {
        callId: savedCall.id,
        roomId: savedCall.roomId
      });

      console.log(`Call started by user ${socket.userId} to user ${receiverId}`);
    } catch (error) {
      console.error('Start call error:', error);
      socket.emit('error', { message: 'Failed to start call' });
    }
  });

  // End call
  socket.on('end-call', async (data: { callId: string }) => {
    try {
      const { callId } = data;

      const callRepository = AppDataSource.getRepository(Call);
      const call = await callRepository.findOne({ where: { id: callId } });

      if (call) {
        // Update call status
        call.status = 'ended';
        call.endedAt = new Date();
        if (call.startedAt) {
          call.duration = Math.floor((new Date().getTime() - call.startedAt.getTime()) / 1000);
        }
        await callRepository.save(call);

        // Notify all users in the call
        io.to(call.roomId).emit('call-ended', {
          callId: call.id,
          duration: call.duration
        });
      }

      console.log(`Call ${callId} ended`);
    } catch (error) {
      console.error('End call error:', error);
    }
  });

  // Call accepted
  socket.on('call-accepted', (data: { callId: string; roomId: string }) => {
    try {
      console.log('Call accepted:', data);
      
      // Notify all users in the room that the call was accepted
      io.to(data.roomId).emit('call-accepted', {
        callId: data.callId,
        roomId: data.roomId
      });
    } catch (error) {
      console.error('Call accepted error:', error);
    }
  });

  // Call declined
  socket.on('call-declined', (data: { callId: string; roomId: string }) => {
    try {
      console.log('Call declined:', data);
      
      // Notify the caller that the call was declined
      socket.broadcast.emit('call-declined', {
        callId: data.callId,
        roomId: data.roomId
      });
    } catch (error) {
      console.error('Call declined error:', error);
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    try {
      if (socket.userId) {
        // Update user status to offline
        const userRepository = AppDataSource.getRepository(User);
        await userRepository.update(socket.userId, {
          status: 'offline',
          lastSeen: new Date()
        });

        // Remove from active users
        activeUsers.delete(socket.userId);

        // Notify other users
        socket.broadcast.emit('user_status_changed', {
          userId: socket.userId,
          status: 'offline',
          lastSeen: new Date()
        });

        console.log(`User ${socket.userId} disconnected`);
      }

      // Clean up room associations
      userRooms.delete(socket.id);
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  });
};