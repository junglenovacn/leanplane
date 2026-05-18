import { Router, type Request, type Response } from 'express';
import QRCode from 'qrcode';
import * as state from '../services/gameState.js';
import type { CreateRoomRequest } from '../../shared/types.js';

const router = Router();

router.post(
  '/',
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as CreateRoomRequest;

    if (!body.rounds || !body.roundDuration || !body.productType || !body.difficulty) {
      res.status(400).json({ success: false, error: 'Missing required fields' });
      return;
    }

    const { room, code } = state.createRoom(body);

    res.status(201).json({
      success: true,
      data: {
        roomId: room.id,
        code,
      },
    });
  }
);

router.get(
  '/lookup/:code',
  (req: Request, res: Response): void => {
    const { code } = req.params;
    const room = state.getRoomByCode(code.toUpperCase());

    if (!room) {
      res.status(404).json({ success: false, error: 'Room not found' });
      return;
    }

    res.json({ success: true, data: { roomId: room.id, code: room.code } });
  }
);

router.get(
  '/available',
  (_req: Request, res: Response): void => {
    const rooms = state.getAvailableRooms();
    res.json({ success: true, data: rooms });
  }
);

router.post(
  '/join',
  (req: Request, res: Response): void => {
    const { roomId, nickname } = req.body as { roomId: string; nickname: string };

    if (!nickname) {
      res.status(400).json({ success: false, error: 'Nickname is required' });
      return;
    }

    if (!roomId) {
      res.status(400).json({ success: false, error: 'RoomId is required' });
      return;
    }

    const room = state.getRoom(roomId);
    if (!room) {
      res.status(404).json({ success: false, error: 'Room not found' });
      return;
    }

    if (room.status === 'finished') {
      res.status(400).json({ success: false, error: 'Game already finished' });
      return;
    }

    const player = state.addPlayer(roomId, nickname);
    if (!player) {
      res.status(500).json({ success: false, error: 'Failed to join room' });
      return;
    }

    res.status(201).json({
      success: true,
      data: {
        playerId: player.id,
        roomId: player.roomId,
        nickname: player.nickname,
      },
    });
  }
);

router.get(
  '/:roomId',
  (req: Request, res: Response): void => {
    const { roomId } = req.params;
    const status = state.getRoomStatusResponse(roomId);

    if (!status) {
      res.status(404).json({ success: false, error: 'Room not found' });
      return;
    }

    res.json({ success: true, data: status });
  }
);

router.get(
  '/:roomId/qrcode',
  async (req: Request, res: Response): Promise<void> => {
    const { roomId } = req.params;
    const room = state.getRoom(roomId);

    if (!room) {
      res.status(404).json({ success: false, error: 'Room not found' });
      return;
    }

    try {
      const url = `${req.protocol}://${req.get('host')}/join/${room.code}`;
      const dataUrl = await QRCode.toDataURL(url);
      res.json({ success: true, data: { qrCode: dataUrl, code: room.code, url } });
    } catch {
      res.status(500).json({ success: false, error: 'Failed to generate QR code' });
    }
  }
);

router.get(
  '/:roomId/results',
  (req: Request, res: Response): void => {
    const { roomId } = req.params;
    const room = state.getRoom(roomId);

    if (!room) {
      res.status(404).json({ success: false, error: 'Room not found' });
      return;
    }

    const results = state.getRoundResults(roomId);
    res.json({ success: true, data: results });
  }
);

export default router;
