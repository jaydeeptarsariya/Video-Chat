import express from 'express';
import { AppDataSource } from '../config/database';
import { Call } from '../entities/Call';
import { User } from '../entities/User';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get call history
router.get('/', async (req: AuthRequest, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const callRepository = AppDataSource.getRepository(Call);
    const calls = await callRepository.find({
      where: [
        { callerId: req.user!.id },
        { receiverId: req.user!.id }
      ],
      relations: ['caller', 'receiver'],
      order: { createdAt: 'DESC' },
      take: Number(limit),
      skip: (Number(page) - 1) * Number(limit)
    });

    return res.json({ 
      calls,
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get call history error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Create a new call
router.post('/', async (req: AuthRequest, res) => {
  try {
    const { receiverId, type = 'video' } = req.body;

    const callRepository = AppDataSource.getRepository(Call);
    const roomId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const call = callRepository.create({
      callerId: req.user!.id,
      receiverId,
      roomId,
      type
    });

    const savedCall = await callRepository.save(call);

    return res.status(201).json({ 
      message: 'Call initiated successfully',
      call: savedCall
    });
  } catch (error) {
    console.error('Create call error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Update call status
router.put('/:callId/status', async (req: AuthRequest, res) => {
  try {
    const { callId } = req.params;
    const { status } = req.body;

    const callRepository = AppDataSource.getRepository(Call);
    const call = await callRepository.findOne({
      where: { id: callId }
    });

    if (!call) {
      return res.status(404).json({ message: 'Call not found' });
    }

    const updateData: any = { status };

    if (status === 'answered') {
      updateData.startedAt = new Date();
    } else if (status === 'ended') {
      updateData.endedAt = new Date();
      if (call.startedAt) {
        updateData.duration = Math.floor((new Date().getTime() - call.startedAt.getTime()) / 1000);
      }
    }

    await callRepository.update(callId, updateData);

    return res.json({ message: 'Call status updated successfully' });
  } catch (error) {
    console.error('Update call status error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Get call by room ID
router.get('/room/:roomId', async (req: AuthRequest, res) => {
  try {
    const { roomId } = req.params;

    const callRepository = AppDataSource.getRepository(Call);
    const call = await callRepository.findOne({
      where: { roomId },
      relations: ['caller', 'receiver']
    });

    if (!call) {
      return res.status(404).json({ message: 'Call not found' });
    }

    return res.json({ call });
  } catch (error) {
    console.error('Get call by room error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;