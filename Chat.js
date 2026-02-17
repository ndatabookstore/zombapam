const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Chat Message model
const ChatMessage = sequelize.define('ChatMessage', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  senderId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  receiverId: {
    type: DataTypes.UUID,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  roomId: {
    type: DataTypes.UUID
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  messageType: {
    type: DataTypes.ENUM('text', 'image', 'file', 'system'),
    defaultValue: 'text'
  },
  attachments: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  readBy: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  deliveredAt: {
    type: DataTypes.DATE
  },
  readAt: {
    type: DataTypes.DATE
  },
  isEdited: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  isDeleted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  deletedFor: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  reactions: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  replyToId: {
    type: DataTypes.UUID,
    references: {
      model: 'ChatMessages',
      key: 'id'
    }
  }
}, {
  timestamps: true,
  indexes: [
    {
      fields: ['senderId']
    },
    {
      fields: ['receiverId']
    },
    {
      fields: ['roomId']
    },
    {
      fields: ['createdAt']
    }
  ]
});

// Chat Room model (for group chats)
const ChatRoom = sequelize.define('ChatRoom', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING
  },
  type: {
    type: DataTypes.ENUM('direct', 'group'),
    defaultValue: 'direct'
  },
  description: {
    type: DataTypes.TEXT
  },
  avatar: {
    type: DataTypes.STRING
  },
  createdBy: {
    type: DataTypes.UUID,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  settings: {
    type: DataTypes.JSONB,
    defaultValue: {
      allowReactions: true,
      allowReplies: true,
      allowAttachments: true,
      retentionDays: 90
    }
  },
  lastMessageAt: {
    type: DataTypes.DATE
  }
}, {
  timestamps: true
});

// Chat Room Members
const ChatRoomMember = sequelize.define('ChatRoomMember', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  roomId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'ChatRooms',
      key: 'id'
    }
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  role: {
    type: DataTypes.ENUM('admin', 'member'),
    defaultValue: 'member'
  },
  joinedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  lastSeenAt: {
    type: DataTypes.DATE
  },
  notifications: {
    type: DataTypes.ENUM('all', 'mentions', 'none'),
    defaultValue: 'all'
  },
  isMuted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  mutedUntil: {
    type: DataTypes.DATE
  }
});

// Relationships
ChatRoom.belongsToMany(User, { through: ChatRoomMember, foreignKey: 'roomId' });
User.belongsToMany(ChatRoom, { through: ChatRoomMember, foreignKey: 'userId' });

ChatMessage.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });
ChatMessage.belongsTo(ChatRoom, { foreignKey: 'roomId' });

module.exports = { ChatMessage, ChatRoom, ChatRoomMember };