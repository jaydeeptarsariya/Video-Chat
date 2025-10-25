import express from 'express';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all users
router.get('/', async (req: AuthRequest, res) => {
  try {
    const userRepository = AppDataSource.getRepository(User);
    const users = await userRepository
      .createQueryBuilder('user')
      .where('user.id != :currentUserId', { currentUserId: req.user!.id })
      .select(['user.id', 'user.username', 'user.firstName', 'user.lastName', 'user.avatar', 'user.status', 'user.lastSeen'])
      .orderBy('user.status', 'DESC')
      .addOrderBy('user.lastSeen', 'DESC')
      .getMany();

    return res.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get user by ID
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({
      where: { id: req.params.id },
      select: ['id', 'username', 'firstName', 'lastName', 'avatar', 'status', 'lastSeen', 'createdAt']
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Update user profile
router.put('/profile', async (req: AuthRequest, res) => {
  try {
    const { firstName, lastName, avatar } = req.body;
    
    const userRepository = AppDataSource.getRepository(User);
    await userRepository.update(
      req.user!.id,
      { firstName, lastName, avatar }
    );

    const updatedUser = await userRepository.findOne({
      where: { id: req.user!.id },
      select: ['id', 'username', 'email', 'firstName', 'lastName', 'avatar', 'status', 'lastSeen', 'createdAt', 'updatedAt']
    });

    return res.json({ 
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Update user status
router.put('/status', async (req: AuthRequest, res) => {
  try {
    const { status } = req.body;
    
    if (!['online', 'offline', 'away', 'busy'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const userRepository = AppDataSource.getRepository(User);
    await userRepository.update(
      req.user!.id,
      { status, lastSeen: new Date() }
    );

    return res.json({ message: 'Status updated successfully' });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Search users
router.get('/search/:query', async (req: AuthRequest, res) => {
  try {
    const { query } = req.params;
    
    const userRepository = AppDataSource.getRepository(User);
    const users = await userRepository
      .createQueryBuilder('user')
      .where('user.id != :currentUserId', { currentUserId: req.user!.id })
      .andWhere(
        '(user.username LIKE :query OR user.firstName LIKE :query OR user.lastName LIKE :query)',
        { query: `%${query}%` }
      )
      .select(['user.id', 'user.username', 'user.firstName', 'user.lastName', 'user.avatar', 'user.status', 'user.lastSeen'])
      .orderBy('user.status', 'DESC')
      .addOrderBy('user.lastSeen', 'DESC')
      .getMany();

    return res.json({ users });
  } catch (error) {
    console.error('Search users error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;