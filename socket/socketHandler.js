import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';
import Chat from '../models/chatModel.js';
import Message from '../models/messageModel.js';

// Get Back4app environment or use defaults
const isProduction = process.env.BACK4APP_ENV === 'production';

export const initializeSocket = (server) => {
  const socketOrigins = isProduction 
    ? [
        "https://your-app-name.back4app.io",
        "https://your-app-name.parsecloud.com",
        /\.back4app\.io$/,
        /\.parsecloud\.com$/,
      ]
    : [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:5000",
        "http://10.0.2.2:19000",
        "http://192.168.100.12:19000",
      ];

  const io = new Server(server, {
    cors: {
      origin: socketOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) {
        return next(new Error("Authentication error: No token provided"));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error("Authentication error: User not found"));
      }
      socket.userId = user._id.toString();
      socket.userNickname = user.nickname || 'Anonymous';
      next();
    } catch (error) {
      console.error("Socket auth error:", error.message);
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.userId} (${socket.userNickname})`);

    socket.join(`user:${socket.userId}`);

    // ✅ Send unread count to user when they connect
    socket.on('get_unread_count', async () => {
      try {
        const unreadCount = await Message.countDocuments({
          recipientId: socket.userId,
          read: false
        });
        socket.emit('unread_count', { count: unreadCount });
      } catch (error) {
        console.error('Error getting unread count:', error);
      }
    });

    User.findByIdAndUpdate(socket.userId, { isOnline: true, lastActive: new Date() })
      .catch(err => console.error("Error updating online status:", err));

    socket.broadcast.emit('user_online', { userId: socket.userId, nickname: socket.userNickname });

    // When user comes online, update delivered status for all undelivered messages
    socket.on('user_online_ack', async () => {
      try {
        const chats = await Chat.find({ 
          participants: socket.userId, 
          isActive: true 
        });
        
        for (const chat of chats) {
          const result = await Message.updateMany(
            { 
              chatId: chat._id, 
              recipientId: socket.userId,
              delivered: false,
              senderId: { $ne: socket.userId }
            },
            { delivered: true }
          );
          
          if (result.modifiedCount > 0) {
            const messages = await Message.find({
              chatId: chat._id,
              recipientId: socket.userId,
              delivered: true
            }).select('_id');
            
            const messageIds = messages.map(m => m._id);
            
            socket.to(`chat:${chat._id}`).emit('messages_delivered', {
              messageIds,
              recipientId: socket.userId
            });
          }
        }
      } catch (error) {
        console.error("Error updating delivered status:", error);
      }
    });

    // Join a chat room
    socket.on('join_chat', async ({ chatId }) => {
      try {
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.isActive) {
          socket.emit('error', { message: 'Chat not found or expired' });
          return;
        }
        if (!chat.participants.includes(socket.userId)) {
          socket.emit('error', { message: 'Unauthorized access to chat' });
          return;
        }

        socket.join(`chat:${chatId}`);
        console.log(`👥 User ${socket.userNickname} joined chat ${chatId}`);

        socket.to(`chat:${chatId}`).emit('user_joined', {
          userId: socket.userId,
          nickname: socket.userNickname,
        });

        // Auto-mark messages as delivered when joining chat
        await Message.updateMany(
          { 
            chatId, 
            recipientId: socket.userId, 
            delivered: false,
            senderId: { $ne: socket.userId }
          },
          { delivered: true }
        );
        
        const deliveredMessages = await Message.find({
          chatId,
          recipientId: socket.userId,
          delivered: true,
          senderId: { $ne: socket.userId }
        }).select('_id');
        
        if (deliveredMessages.length > 0) {
          io.to(`chat:${chatId}`).emit('messages_delivered', {
            messageIds: deliveredMessages.map(m => m._id),
            recipientId: socket.userId
          });
        }
      } catch (error) {
        console.error("Error joining chat:", error);
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    socket.on('leave_chat', ({ chatId }) => {
      socket.leave(`chat:${chatId}`);
      socket.to(`chat:${chatId}`).emit('user_left', {
        userId: socket.userId,
        nickname: socket.userNickname,
      });
    });

    // Send message with delivered tracking
    socket.on('send_message', async ({ chatId, content }) => {
      try {
        if (!content || content.trim().length === 0) {
          socket.emit('error', { message: 'Message content is required' });
          return;
        }

        const chat = await Chat.findById(chatId);
        if (!chat || !chat.isActive) {
          socket.emit('error', { message: 'Chat not found or expired' });
          return;
        }

        if (new Date() > chat.expiresAt) {
          chat.isActive = false;
          await chat.save();
          io.to(`chat:${chatId}`).emit('chat_expired', { chatId });
          return;
        }

        if (!chat.participants.includes(socket.userId)) {
          socket.emit('error', { message: 'Unauthorized' });
          return;
        }

        const recipientId = chat.participants.find(p => p.toString() !== socket.userId);
        
        const recipient = await User.findById(recipientId);
        const isRecipientOnline = recipient && recipient.isOnline === true;

        const message = await Message.create({
          chatId,
          senderId: socket.userId,
          recipientId: recipientId,
          content: content.trim(),
          senderNickname: socket.userNickname,
          expiresAt: chat.expiresAt,
          delivered: isRecipientOnline,
          read: false,
        });

        chat.lastMessage = content.trim();
        chat.lastMessageTime = new Date();
        await chat.save();

        const messageData = {
          _id: message._id,
          chatId: message.chatId,
          senderId: message.senderId,
          senderNickname: message.senderNickname,
          content: message.content,
          createdAt: message.createdAt,
          read: message.read,
          delivered: message.delivered,
        };

        // Broadcast to chat room
        io.to(`chat:${chatId}`).emit('receive_message', messageData);

        // ✅ Send browser notification if user is not in chat
        // Get all sockets in the chat room
        const roomSockets = await io.in(`chat:${chatId}`).fetchSockets();
        const isRecipientInChat = roomSockets.some(s => s.userId === recipientId.toString());

        if (!isRecipientInChat) {
          // Emit notification to user's personal room
          io.to(`user:${recipientId}`).emit('new_message_notification', {
            chatId,
            senderNickname: socket.userNickname,
            message: content.trim(),
            messageId: message._id,
            timestamp: new Date()
          });
        }

        // If recipient is offline, send offline notification
        if (!isRecipientOnline) {
          io.to(`user:${recipientId}`).emit('new_message_offline', {
            chatId,
            messageId: message._id,
            senderNickname: socket.userNickname
          });
        }
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('typing', ({ chatId, isTyping }) => {
      socket.to(`chat:${chatId}`).emit('typing', {
        userId: socket.userId,
        nickname: socket.userNickname,
        isTyping,
      });
    });

    // Mark messages as read
    socket.on('mark_read', async ({ chatId }) => {
      try {
        const result = await Message.updateMany(
          { chatId, senderId: { $ne: socket.userId }, read: false },
          { read: true }
        );
        
        if (result.modifiedCount > 0) {
          const messages = await Message.find({
            chatId,
            senderId: { $ne: socket.userId },
            read: true
          }).select('_id');
          
          const messageIds = messages.map(m => m._id);
          
          socket.to(`chat:${chatId}`).emit('messages_read', { 
            messageIds,
            userId: socket.userId 
          });
        }
      } catch (error) {
        console.error('Error marking messages as read:', error);
      }
    });

    socket.on('disconnect', async () => {
      console.log(`❌ User disconnected: ${socket.userNickname} (${socket.userId})`);

      try {
        await User.findByIdAndUpdate(socket.userId, {
          isOnline: false,
          lastActive: new Date(),
        });
      } catch (error) {
        console.error("Error updating offline status:", error);
      }

      socket.broadcast.emit('user_offline', { userId: socket.userId });
    });





// socket/socketHandler.js - Add this inside io.on('connection')

// socket/socketHandler.js - Update the delete_message event

// Delete single message
socket.on('delete_message', async ({ chatId, messageId }) => {
  try {
    console.log(`🗑️ Deleting message ${messageId} from chat ${chatId} by user ${socket.userId}`);
    
    const message = await Message.findById(messageId);
    
    if (!message) {
      socket.emit('error', { message: 'Message not found' });
      return;
    }
    
    // Verify user is the sender
    if (message.senderId.toString() !== socket.userId) {
      socket.emit('error', { message: 'You can only delete your own messages' });
      return;
    }
    
    // Delete the message
    await Message.findByIdAndDelete(messageId);
    console.log('✅ Message deleted from database');
    
    // Update chat last message if needed
    const lastMessage = await Message.findOne({ chatId })
      .sort({ createdAt: -1 })
      .limit(1);
    
    const chat = await Chat.findById(chatId);
    if (chat) {
      if (lastMessage) {
        chat.lastMessage = lastMessage.content;
        chat.lastMessageTime = lastMessage.createdAt;
      } else {
        chat.lastMessage = "No messages yet";
        chat.lastMessageTime = chat.createdAt;
      }
      await chat.save();
      console.log('✅ Chat last message updated');
    }
    
    // ✅ Broadcast to ALL users in chat (including sender) that message was deleted
    io.to(`chat:${chatId}`).emit('message_deleted', { 
      messageId, 
      chatId,
      deletedBy: socket.userId 
    });
    
    console.log(`📡 Broadcasted message_deleted event to chat:${chatId}`);
    
  } catch (error) {
    console.error('Error deleting message:', error);
    socket.emit('error', { message: 'Failed to delete message' });
  }
});





  });

  return io;
};
