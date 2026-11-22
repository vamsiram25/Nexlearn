import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import prisma from '../utils/prisma';
import { JwtPayload } from '../types';

interface AuthenticatedSocket extends Socket {
  user?: JwtPayload;
}

export function setupSocket(io: SocketIOServer): void {
  // Authentication middleware
  io.use((socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`User connected: ${socket.user?.userId}`);

    // Join a live class room
    socket.on('join-room', async (roomId: string) => {
      socket.join(roomId);
      console.log(`User ${socket.user?.userId} joined room ${roomId}`);

      // Notify room
      socket.to(roomId).emit('user-joined', {
        userId: socket.user?.userId,
        name: socket.user?.email,
        timestamp: new Date().toISOString(),
      });
    });

    // Leave a room
    socket.on('leave-room', (roomId: string) => {
      socket.leave(roomId);
      socket.to(roomId).emit('user-left', {
        userId: socket.user?.userId,
        timestamp: new Date().toISOString(),
      });
    });

    // Chat message in live class
    socket.on('chat-message', async (data: { roomId: string; content: string; liveClassId: string }) => {
      try {
        // Save to database
        const message = await prisma.chatMessage.create({
          data: {
            content: data.content,
            userId: socket.user!.userId,
            liveClassId: data.liveClassId,
          },
          include: {
            user: {
              select: { id: true, name: true, avatar: true },
            },
          },
        });

        // Broadcast to room
        io.to(data.roomId).emit('new-message', message);
      } catch (error) {
        console.error('Chat message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // WebRTC signaling
    socket.on('offer', (data: { roomId: string; offer: any; to: string }) => {
      socket.to(data.to).emit('offer', {
        offer: data.offer,
        from: socket.id,
      });
    });

    socket.on('answer', (data: { roomId: string; answer: any; to: string }) => {
      socket.to(data.to).emit('answer', {
        answer: data.answer,
        from: socket.id,
      });
    });

    socket.on('ice-candidate', (data: { roomId: string; candidate: any; to: string }) => {
      socket.to(data.to).emit('ice-candidate', {
        candidate: data.candidate,
        from: socket.id,
      });
    });

    // Screen sharing
    socket.on('screen-share-start', (roomId: string) => {
      socket.to(roomId).emit('screen-share-started', {
        userId: socket.user?.userId,
      });
    });

    socket.on('screen-share-stop', (roomId: string) => {
      socket.to(roomId).emit('screen-share-stopped', {
        userId: socket.user?.userId,
      });
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user?.userId}`);
    });
  });
}
