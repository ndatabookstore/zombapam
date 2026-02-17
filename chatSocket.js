const jwt = require('jsonwebtoken');
const { ChatMessage, ChatRoom, ChatRoomMember } = require('../models/Chat');
const User = require('../models/User');
const logger = require('../utils/logger');

let io;

const setupSockets = (socketIO) => {
  io = socketIO;
  
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.id);
      
      if (!user) {
        return next(new Error('User not found'));
      }
      
      socket.user = user;
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Invalid token'));
    }
  });
  
  io.on('connection', (socket) => {
    logger.info(`User connected: ${socket.user.id} - ${socket.user.firstName} ${socket.user.lastName}`);
    
    // Join user's rooms
    joinUserRooms(socket);
    
    // Handle joining a room
    socket.on('join-room', async (roomId) => {
      try {
        const isMember = await ChatRoomMember.findOne({
          where: { roomId, userId: socket.user.id }
        });
        
        if (isMember) {
          socket.join(`room-${roomId}`);
          socket.to(`room-${roomId}`).emit('user-joined', {
            userId: socket.user.id,
            name: `${socket.user.firstName} ${socket.user.lastName}`,
            timestamp: new Date()
          });
          logger.debug(`User ${socket.user.id} joined room ${roomId}`);
        }
      } catch (error) {
        logger.error('Join room error:', error);
      }
    });
    
    // Handle leaving a room
    socket.on('leave-room', (roomId) => {
      socket.leave(`room-${roomId}`);
      socket.to(`room-${roomId}`).emit('user-left', {
        userId: socket.user.id,
        name: `${socket.user.firstName} ${socket.user.lastName}`,
        timestamp: new Date()
      });
      logger.debug(`User ${socket.user.id} left room ${roomId}`);
    });
    
    // Handle typing indicator
    socket.on('typing', ({ roomId, isTyping }) => {
      socket.to(`room-${roomId}`).emit('user-typing', {
        userId: socket.user.id,
        name: `${socket.user.firstName} ${socket.user.lastName}`,
        isTyping,
        roomId
      });
    });
    
    // Handle message delivery receipt
    socket.on('message-delivered', ({ messageId, roomId }) => {
      socket.to(`room-${roomId}`).emit('message-delivered', {
        messageId,
        userId: socket.user.id,
        timestamp: new Date()
      });
    });
    
    // Handle message read receipt
    socket.on('message-read', ({ messageId, roomId }) => {
      socket.to(`room-${roomId}`).emit('message-read', {
        messageId,
        userId: socket.user.id,
        timestamp: new Date()
      });
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
      logger.info(`User disconnected: ${socket.user.id}`);
      
      // Notify rooms that user went offline
      socket.rooms.forEach(room => {
        if (room.startsWith('room-')) {
          socket.to(room).emit('user-offline', {
            userId: socket.user.id,
            timestamp: new Date()
          });
        }
      });
    });
  });
  
  return io;
};

// Helper function to join user to all their rooms
const joinUserRooms = async (socket) => {
  try {
    const rooms = await ChatRoom.findAll({
      include: [
        {
          model: User,
          where: { id: socket.user.id },
          through: { attributes: [] }
        }
      ]
    });
    
    rooms.forEach(room => {
      socket.join(`room-${room.id}`);
    });
    
    // Notify rooms that user is online
    rooms.forEach(room => {
      socket.to(`room-${room.id}`).emit('user-online', {
        userId: socket.user.id,
        name: `${socket.user.firstName} ${socket.user.lastName}`,
        timestamp: new Date()
      });
    });
    
    logger.debug(`User ${socket.user.id} joined ${rooms.length} rooms`);
  } catch (error) {
    logger.error('Join user rooms error:', error);
  }
};

// Get IO instance
const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

// Emit to specific user
const emitToUser = (userId, event, data) => {
  const sockets = io.sockets.sockets;
  sockets.forEach(socket => {
    if (socket.user && socket.user.id === userId) {
      socket.emit(event, data);
    }
  });
};

// Emit to room
const emitToRoom = (roomId, event, data) => {
  io.to(`room-${roomId}`).emit(event, data);
};

// Broadcast to all connected users
const broadcast = (event, data) => {
  io.emit(event, data);
};

module.exports = {
  setupSockets,
  getIO,
  emitToUser,
  emitToRoom,
  broadcast
};