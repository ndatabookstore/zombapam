const { Op } = require('sequelize');
const { ChatMessage, ChatRoom, ChatRoomMember } = require('../models/Chat');
const User = require('../models/User');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');
const { getIO } = require('../sockets/chatSocket');

// Get user's chat rooms
const getUserRooms = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const rooms = await ChatRoom.findAll({
      include: [
        {
          model: User,
          where: { id: userId },
          through: { attributes: ['lastSeenAt', 'notifications', 'isMuted'] }
        },
        {
          model: ChatMessage,
          as: 'lastMessage',
          limit: 1,
          order: [['createdAt', 'DESC']],
          separate: true
        }
      ],
      order: [['lastMessageAt', 'DESC NULLS LAST']]
    });
    
    // Get unread counts for each room
    for (const room of rooms) {
      const unreadCount = await ChatMessage.count({
        where: {
          roomId: room.id,
          createdAt: {
            [Op.gt]: room.ChatRoomMember?.lastSeenAt || new Date(0)
          },
          senderId: { [Op.ne]: userId }
        }
      });
      room.dataValues.unreadCount = unreadCount;
    }
    
    res.json({
      status: 'success',
      data: rooms
    });
  } catch (error) {
    logger.error('Get user rooms error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch chat rooms'
    });
  }
};

// Create or get direct message room
const getOrCreateDirectRoom = async (req, res) => {
  try {
    const { userId } = req.body;
    const currentUserId = req.user.id;
    
    // Check if room already exists
    const existingRoom = await ChatRoom.findOne({
      where: { type: 'direct' },
      include: [
        {
          model: User,
          where: { id: [currentUserId, userId] },
          through: { attributes: [] }
        }
      ],
      having: sequelize.literal('COUNT(DISTINCT "Users"."id") = 2'),
      group: ['ChatRoom.id']
    });
    
    if (existingRoom) {
      return res.json({
        status: 'success',
        data: existingRoom
      });
    }
    
    // Create new direct room
    const room = await ChatRoom.create({
      type: 'direct',
      createdBy: currentUserId
    });
    
    // Add members
    await ChatRoomMember.bulkCreate([
      { roomId: room.id, userId: currentUserId },
      { roomId: room.id, userId }
    ]);
    
    // Fetch room with members
    const newRoom = await ChatRoom.findByPk(room.id, {
      include: [{ model: User, attributes: ['id', 'firstName', 'lastName', 'avatar'] }]
    });
    
    res.status(201).json({
      status: 'success',
      data: newRoom
    });
  } catch (error) {
    logger.error('Create direct room error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create chat room'
    });
  }
};

// Create group room
const createGroupRoom = async (req, res) => {
  try {
    const { name, description, memberIds } = req.body;
    const currentUserId = req.user.id;
    
    const room = await ChatRoom.create({
      name,
      description,
      type: 'group',
      createdBy: currentUserId
    });
    
    // Add all members
    const members = [currentUserId, ...memberIds];
    const memberEntries = members.map(userId => ({
      roomId: room.id,
      userId,
      role: userId === currentUserId ? 'admin' : 'member'
    }));
    
    await ChatRoomMember.bulkCreate(memberEntries);
    
    // Fetch complete room
    const newRoom = await ChatRoom.findByPk(room.id, {
      include: [{ model: User, attributes: ['id', 'firstName', 'lastName', 'avatar'] }]
    });
    
    res.status(201).json({
      status: 'success',
      data: newRoom
    });
  } catch (error) {
    logger.error('Create group room error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create group room'
    });
  }
};

// Get room messages
const getRoomMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const {
      page = 1,
      limit = 50,
      before
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    const where = { roomId };
    if (before) {
      where.createdAt = { [Op.lt]: new Date(before) };
    }
    
    const messages = await ChatMessage.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        }
      ]
    });
    
    // Mark messages as read
    await ChatMessage.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          roomId,
          senderId: { [Op.ne]: req.user.id },
          isRead: false
        }
      }
    );
    
    // Update last seen
    await ChatRoomMember.update(
      { lastSeenAt: new Date() },
      { where: { roomId, userId: req.user.id } }
    );
    
    res.json({
      status: 'success',
      data: {
        messages: messages.rows.reverse(),
        pagination: {
          total: messages.count,
          page: parseInt(page),
          pages: Math.ceil(messages.count / limit),
          hasMore: offset + messages.rows.length < messages.count
        }
      }
    });
  } catch (error) {
    logger.error('Get room messages error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch messages'
    });
  }
};

// Send message
const sendMessage = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { message, messageType, replyToId } = req.body;
    const senderId = req.user.id;
    
    // Verify user is member of room
    const member = await ChatRoomMember.findOne({
      where: { roomId, userId: senderId }
    });
    
    if (!member) {
      return res.status(403).json({
        status: 'error',
        message: 'You are not a member of this room'
      });
    }
    
    // Handle file attachments
    let attachments = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        // Upload to S3 or local storage
        const result = await uploadFile(file, 'chat-attachments');
        attachments.push(result);
      }
    }
    
    const newMessage = await ChatMessage.create({
      roomId,
      senderId,
      message,
      messageType: messageType || (attachments.length > 0 ? 'file' : 'text'),
      attachments,
      replyToId
    });
    
    // Update room's last message time
    await ChatRoom.update(
      { lastMessageAt: new Date() },
      { where: { id: roomId } }
    );
    
    // Fetch complete message with sender info
    const completeMessage = await ChatMessage.findByPk(newMessage.id, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'firstName', 'lastName', 'avatar']
        }
      ]
    });
    
    // Get all room members for notifications
    const members = await ChatRoomMember.findAll({
      where: { roomId, userId: { [Op.ne]: senderId } },
      include: [{ model: User, attributes: ['id', 'email', 'notificationPreferences'] }]
    });
    
    // Send real-time message via Socket.io
    const io = getIO();
    io.to(`room-${roomId}`).emit('newMessage', completeMessage);
    
    // Send push notifications to offline members
    for (const member of members) {
      if (!member.User) continue;
      
      // Check if member has chat notifications enabled
      if (member.User.notificationPreferences?.chat !== false && !member.isMuted) {
        // Create in-app notification
        await Notification.create({
          userId: member.userId,
          type: 'chat_message',
          title: `New message from ${req.user.firstName} ${req.user.lastName}`,
          message: message.substring(0, 100),
          data: { roomId, messageId: newMessage.id },
          priority: 'low'
        });
        
        // TODO: Send push notification via Firebase/OneSignal
      }
    }
    
    res.status(201).json({
      status: 'success',
      data: completeMessage
    });
  } catch (error) {
    logger.error('Send message error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to send message'
    });
  }
};

// Edit message
const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { message } = req.body;
    
    const msg = await ChatMessage.findByPk(messageId);
    
    if (!msg) {
      return res.status(404).json({
        status: 'error',
        message: 'Message not found'
      });
    }
    
    if (msg.senderId !== req.user.id) {
      return res.status(403).json({
        status: 'error',
        message: 'You can only edit your own messages'
      });
    }
    
    await msg.update({
      message,
      isEdited: true
    });
    
    // Notify room about edit
    const io = getIO();
    io.to(`room-${msg.roomId}`).emit('messageEdited', {
      messageId: msg.id,
      message: msg.message,
      editedAt: msg.updatedAt
    });
    
    res.json({
      status: 'success',
      data: msg
    });
  } catch (error) {
    logger.error('Edit message error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to edit message'
    });
  }
};

// Delete message
const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { deleteFor } = req.body; // 'me' or 'everyone'
    
    const msg = await ChatMessage.findByPk(messageId);
    
    if (!msg) {
      return res.status(404).json({
        status: 'error',
        message: 'Message not found'
      });
    }
    
    if (deleteFor === 'everyone') {
      // Only sender or admin can delete for everyone
      const isAdmin = await ChatRoomMember.findOne({
        where: {
          roomId: msg.roomId,
          userId: req.user.id,
          role: 'admin'
        }
      });
      
      if (msg.senderId !== req.user.id && !isAdmin) {
        return res.status(403).json({
          status: 'error',
          message: 'You can only delete your own messages'
        });
      }
      
      await msg.update({ isDeleted: true });
      
      // Notify room about deletion
      const io = getIO();
      io.to(`room-${msg.roomId}`).emit('messageDeleted', {
        messageId: msg.id,
        deletedBy: req.user.id
      });
    } else {
      // Delete for current user only
      const deletedFor = msg.deletedFor || [];
      deletedFor.push(req.user.id);
      await msg.update({ deletedFor });
    }
    
    res.json({
      status: 'success',
      message: 'Message deleted successfully'
    });
  } catch (error) {
    logger.error('Delete message error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete message'
    });
  }
};

// Add reaction to message
const addReaction = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { reaction } = req.body;
    
    const msg = await ChatMessage.findByPk(messageId);
    
    if (!msg) {
      return res.status(404).json({
        status: 'error',
        message: 'Message not found'
      });
    }
    
    const reactions = msg.reactions || {};
    if (!reactions[reaction]) {
      reactions[reaction] = [];
    }
    
    // Toggle reaction
    const userIndex = reactions[reaction].indexOf(req.user.id);
    if (userIndex === -1) {
      reactions[reaction].push(req.user.id);
    } else {
      reactions[reaction].splice(userIndex, 1);
      if (reactions[reaction].length === 0) {
        delete reactions[reaction];
      }
    }
    
    await msg.update({ reactions });
    
    // Notify room about reaction
    const io = getIO();
    io.to(`room-${msg.roomId}`).emit('messageReaction', {
      messageId: msg.id,
      reactions: msg.reactions,
      userId: req.user.id,
      reaction
    });
    
    res.json({
      status: 'success',
      data: { reactions: msg.reactions }
    });
  } catch (error) {
    logger.error('Add reaction error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to add reaction'
    });
  }
};

// Mark messages as read
const markAsRead = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { messageIds } = req.body;
    
    await ChatMessage.update(
      { isRead: true, readAt: new Date() },
      {
        where: {
          id: messageIds,
          senderId: { [Op.ne]: req.user.id }
        }
      }
    );
    
    // Update last seen
    await ChatRoomMember.update(
      { lastSeenAt: new Date() },
      { where: { roomId, userId: req.user.id } }
    );
    
    res.json({
      status: 'success',
      message: 'Messages marked as read'
    });
  } catch (error) {
    logger.error('Mark as read error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to mark messages as read'
    });
  }
};

// Update room settings
const updateRoomSettings = async (req, res) => {
  try {
    const { roomId } = req.params;
    const settings = req.body;
    
    // Check if user is admin
    const member = await ChatRoomMember.findOne({
      where: { roomId, userId: req.user.id }
    });
    
    if (!member || member.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Only admins can update room settings'
      });
    }
    
    await ChatRoom.update(
      { settings },
      { where: { id: roomId } }
    );
    
    res.json({
      status: 'success',
      message: 'Room settings updated'
    });
  } catch (error) {
    logger.error('Update room settings error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update room settings'
    });
  }
};

// Add members to group
const addMembers = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { userIds } = req.body;
    
    // Check if user is admin
    const member = await ChatRoomMember.findOne({
      where: { roomId, userId: req.user.id }
    });
    
    if (!member || member.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Only admins can add members'
      });
    }
    
    const members = userIds.map(userId => ({
      roomId,
      userId,
      role: 'member'
    }));
    
    await ChatRoomMember.bulkCreate(members, { ignoreDuplicates: true });
    
    // Get added users
    const users = await User.findAll({
      where: { id: userIds },
      attributes: ['id', 'firstName', 'lastName', 'avatar']
    });
    
    // Notify room about new members
    const io = getIO();
    io.to(`room-${roomId}`).emit('membersAdded', {
      roomId,
      members: users,
      addedBy: req.user.id
    });
    
    res.json({
      status: 'success',
      data: users
    });
  } catch (error) {
    logger.error('Add members error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to add members'
    });
  }
};

// Remove member from group
const removeMember = async (req, res) => {
  try {
    const { roomId, userId } = req.params;
    
    // Check if user is admin
    const adminMember = await ChatRoomMember.findOne({
      where: { roomId, userId: req.user.id }
    });
    
    if (!adminMember || adminMember.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Only admins can remove members'
      });
    }
    
    await ChatRoomMember.destroy({
      where: { roomId, userId }
    });
    
    // Notify room about removal
    const io = getIO();
    io.to(`room-${roomId}`).emit('memberRemoved', {
      roomId,
      userId,
      removedBy: req.user.id
    });
    
    res.json({
      status: 'success',
      message: 'Member removed successfully'
    });
  } catch (error) {
    logger.error('Remove member error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to remove member'
    });
  }
};

// Leave room
const leaveRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    const member = await ChatRoomMember.findOne({
      where: { roomId, userId: req.user.id }
    });
    
    if (!member) {
      return res.status(404).json({
        status: 'error',
        message: 'You are not a member of this room'
      });
    }
    
    // If admin and last admin, assign new admin
    if (member.role === 'admin') {
      const otherAdmins = await ChatRoomMember.count({
        where: { roomId, role: 'admin', userId: { [Op.ne]: req.user.id } }
      });
      
      if (otherAdmins === 0) {
        // Assign oldest member as admin
        const oldestMember = await ChatRoomMember.findOne({
          where: { roomId, userId: { [Op.ne]: req.user.id } },
          order: [['createdAt', 'ASC']]
        });
        
        if (oldestMember) {
          await oldestMember.update({ role: 'admin' });
        }
      }
    }
    
    await member.destroy();
    
    // Notify room
    const io = getIO();
    io.to(`room-${roomId}`).emit('memberLeft', {
      roomId,
      userId: req.user.id
    });
    
    res.json({
      status: 'success',
      message: 'Left room successfully'
    });
  } catch (error) {
    logger.error('Leave room error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to leave room'
    });
  }
};

module.exports = {
  getUserRooms,
  getOrCreateDirectRoom,
  createGroupRoom,
  getRoomMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  addReaction,
  markAsRead,
  updateRoomSettings,
  addMembers,
  removeMember,
  leaveRoom
};