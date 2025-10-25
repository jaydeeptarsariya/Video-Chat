import express from 'express';
import { AppDataSource } from '../config/database';
import { Message } from '../entities/Message';
import { User } from '../entities/User';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get messages for a room
router.get('/:roomId', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const messageRepository = AppDataSource.getRepository(Message);
    const messages = await messageRepository.find({
      where: { roomId },
      relations: ['sender'],
      order: { createdAt: 'DESC' },
      take: Number(limit),
      skip: (Number(page) - 1) * Number(limit)
    });

    return res.json({ 
      messages: messages.reverse(),
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get messages error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Send a message
router.post('/', async (req: AuthRequest, res) => {
  try {
    const { receiverId, roomId, content, type = 'text' } = req.body;

    const messageRepository = AppDataSource.getRepository(Message);
    const message = messageRepository.create({
      senderId: req.user!.id,
      receiverId,
      roomId,
      content,
      type
    });

    const savedMessage = await messageRepository.save(message);
    
    // Populate sender information
    const messageWithSender = await messageRepository.findOne({
      where: { id: savedMessage.id },
      relations: ['sender']
    });

    return res.status(201).json({ 
      message: 'Message sent successfully',
      data: messageWithSender
    });
  } catch (error) {
    console.error('Send message error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Mark messages as read
router.put('/:roomId/read', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;

    const messageRepository = AppDataSource.getRepository(Message);
    await messageRepository.update(
      { roomId, receiverId: req.user!.id, isRead: false },
      { isRead: true }
    );

    return res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark messages as read error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Edit a message
router.put('/:messageId', async (req: AuthRequest, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    const messageRepository = AppDataSource.getRepository(Message);
    const message = await messageRepository.findOne({
      where: { id: messageId, senderId: req.user!.id }
    });

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await messageRepository.update(messageId, {
      content,
      editedAt: new Date()
    });

    return res.json({ message: 'Message updated successfully' });
  } catch (error) {
    console.error('Edit message error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete a message
router.delete('/:messageId', async (req: AuthRequest, res) => {
  try {
    const { messageId } = req.params;

    const messageRepository = AppDataSource.getRepository(Message);
    const message = await messageRepository.findOne({
      where: { id: messageId, senderId: req.user!.id }
    });

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await messageRepository.update(messageId, { isDeleted: true });

    return res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete message error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;