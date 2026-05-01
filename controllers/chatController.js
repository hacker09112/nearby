// import { catchAsyncError } from '../middleware/catchAsyncError.js';
// import Chat from '../models/chatModel.js';
// import Message from '../models/messageModel.js';
// import User from '../models/userModel.js';
// import ErrorHandler from '../middleware/error.js';

// /**
//  * Create a new chat session with another user
//  * POST /api/chat/create
//  */
// export const createChat = catchAsyncError(async (req, res, next) => {
//   const { recipientId } = req.body;

//   if (!recipientId) {
//     return next(new ErrorHandler("Recipient ID is required", 400));
//   }

//   const user = await User.findById(req.user._id);
//   const recipient = await User.findById(recipientId);

//   if (!recipient) {
//     return next(new ErrorHandler("Recipient not found", 404));
//   }

//   // Check if recipient is blocked
//   if (user.blockedUsers.includes(recipientId)) {
//     return next(new ErrorHandler("You have blocked this user", 403));
//   }

//   // Check if already in an active chat with this user
//   const existingChat = await Chat.findOne({
//     participants: { $all: [req.user._id, recipientId] },
//     isActive: true,
//   });

//   if (existingChat) {
//     return res.status(200).json({
//       success: true,
//       chat: existingChat,
//     });
//   }

//   // Create new chat with 1-hour expiry
//   const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

//   const chat = await Chat.create({
//     participants: [req.user._id, recipientId],
//     participantNicknames: {
//       [req.user._id.toString()]: user.nickname,
//       [recipientId.toString()]: recipient.nickname,
//     },
//     expiresAt: oneHourFromNow,
//   });

//   res.status(201).json({
//     success: true,
//     chat,
//   });
// });

// /**
//  * Get all active chats for current user
//  * GET /api/chat/my-chats
//  */
// export const getMyChats = catchAsyncError(async (req, res, next) => {
//   const chats = await Chat.find({
//     participants: req.user._id,
//     isActive: true,
//   }).sort({ lastMessageTime: -1 });

//   res.status(200).json({
//     success: true,
//     chats,
//   });
// });

// /**
//  * Get messages for a specific chat
//  * GET /api/chat/:chatId/messages
//  */
// export const getChatMessages = catchAsyncError(async (req, res, next) => {
//   const { chatId } = req.params;

//   const chat = await Chat.findById(chatId);

//   if (!chat) {
//     return next(new ErrorHandler("Chat not found", 404));
//   }

//   // Verify user is a participant
//   if (!chat.participants.includes(req.user._id)) {
//     return next(new ErrorHandler("Unauthorized access to chat", 403));
//   }

//   // Check if chat has expired
//   if (new Date() > chat.expiresAt) {
//     chat.isActive = false;
//     await chat.save();
//     return next(new ErrorHandler("This chat has expired", 410));
//   }

//   const messages = await Message.find({ chatId })
//     .sort({ createdAt: 1 })
//     .select('senderId senderNickname content createdAt read');

//   res.status(200).json({
//     success: true,
//     chat,
//     messages,
//   });
// });

// /**
//  * Send a message in a chat (HTTP fallback, Socket.io is primary)
//  * POST /api/chat/:chatId/message
//  */
// export const sendMessage = catchAsyncError(async (req, res, next) => {
//   const { chatId } = req.params;
//   const { content } = req.body;

//   if (!content || content.trim().length === 0) {
//     return next(new ErrorHandler("Message content is required", 400));
//   }

//   const chat = await Chat.findById(chatId);

//   if (!chat || !chat.isActive) {
//     return next(new ErrorHandler("Chat not found or expired", 404));
//   }

//   if (!chat.participants.includes(req.user._id)) {
//     return next(new ErrorHandler("Unauthorized", 403));
//   }

//   const user = await User.findById(req.user._id);

//   const message = await Message.create({
//     chatId,
//     senderId: req.user._id,
//     content: content.trim(),
//     senderNickname: user.nickname,
//     expiresAt: chat.expiresAt,
//   });

//   // Update chat last message
//   chat.lastMessage = content.trim();
//   chat.lastMessageTime = new Date();
//   await chat.save();

//   res.status(201).json({
//     success: true,
//     message,
//   });
// });

// /**
//  * Delete/expire a chat manually
//  * DELETE /api/chat/:chatId
//  */
// export const deleteChat = catchAsyncError(async (req, res, next) => {
//   const { chatId } = req.params;

//   const chat = await Chat.findById(chatId);

//   if (!chat) {
//     return next(new ErrorHandler("Chat not found", 404));
//   }

//   if (!chat.participants.includes(req.user._id)) {
//     return next(new ErrorHandler("Unauthorized", 403));
//   }

//   chat.isActive = false;
//   await chat.save();

//   // Also delete associated messages immediately
//   await Message.deleteMany({ chatId });

//   res.status(200).json({
//     success: true,
//     message: "Chat deleted successfully",
//   });
// });














import { catchAsyncError } from '../middleware/catchAsyncError.js';
import Chat from '../models/chatModel.js';
import Message from '../models/messageModel.js';
import User from '../models/userModel.js';
import ErrorHandler from '../middleware/error.js';

/**
 * Create a new chat session with another user
 * POST /api/chat/create
 */
// export const createChat = catchAsyncError(async (req, res, next) => {
//   const { recipientId } = req.body;

//   if (!recipientId) {
//     return next(new ErrorHandler("Recipient ID is required", 400));
//   }

//   const user = await User.findById(req.user._id);
//   const recipient = await User.findById(recipientId);

//   if (!recipient) {
//     return next(new ErrorHandler("Recipient not found", 404));
//   }

//   // Check if recipient is blocked
//   if (user.blockedUsers.includes(recipientId)) {
//     return next(new ErrorHandler("You have blocked this user", 403));
//   }

//   // Check if already in an active chat with this user
//   const existingChat = await Chat.findOne({
//     participants: { $all: [req.user._id, recipientId] },
//     isActive: true,
//   });

//   if (existingChat) {
//     return res.status(200).json({
//       success: true,
//       chat: existingChat,
//       message: "Existing chat found",
//     });
//   }

//   // Create new chat with 1-hour expiry
//   const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

//   const chat = await Chat.create({
//     participants: [req.user._id, recipientId],
//     participantNicknames: {
//       [req.user._id.toString()]: user.nickname,
//       [recipientId.toString()]: recipient.nickname,
//     },
//     expiresAt: oneHourFromNow,
//     isActive: true,
//     lastMessage: "",
//     lastMessageTime: new Date(),
//     createdAt: new Date(),
//   });

//   // Populate the chat with participant info for response
//   const populatedChat = await Chat.findById(chat._id);

//   res.status(201).json({
//     success: true,
//     chat: populatedChat,
//     message: "Chat created successfully",
//   });
// });

// controllers/chatController.js - COMPLETE FIX


export const createChat = catchAsyncError(async (req, res, next) => {
  const { recipientId } = req.body;

  if (!recipientId) {
    return next(new ErrorHandler("Recipient ID is required", 400));
  }

  const user = await User.findById(req.user._id);
  const recipient = await User.findById(recipientId);

  if (!recipient) {
    return next(new ErrorHandler("Recipient not found", 404));
  }

  // Check if recipient is blocked
  if (user.blockedUsers.includes(recipientId)) {
    return next(new ErrorHandler("You have blocked this user", 403));
  }

  // Check if already in an active chat with this user
  const existingChat = await Chat.findOne({
    participants: { $all: [req.user._id, recipientId] },
    isActive: true,
  });

  if (existingChat) {
    return res.status(200).json({
      success: true,
      chat: existingChat,
      message: "Existing chat found",
    });
  }

  // Create new chat with 1-hour expiry
  const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);

  const chat = await Chat.create({
    participants: [req.user._id, recipientId],
    participantNicknames: {
      [req.user._id.toString()]: user.nickname,
      [recipientId.toString()]: recipient.nickname,
    },
    // ✅ Store profile pictures
    participantProfilePictures: {
      [req.user._id.toString()]: user.profilePicture || '',
      [recipientId.toString()]: recipient.profilePicture || '',
    },
    expiresAt: oneHourFromNow,
    isActive: true,
    lastMessage: "",
    lastMessageTime: new Date(),
    createdAt: new Date(),
  });

  // Populate the chat with participant info for response
  const populatedChat = await Chat.findById(chat._id);

  res.status(201).json({
    success: true,
    chat: populatedChat,
    message: "Chat created successfully",
  });
});

// export const getMyChats = catchAsyncError(async (req, res, next) => {
//   console.log('🔍 Fetching chats for user:', req.user._id);
  
//   const chats = await Chat.find({
//     participants: req.user._id,
//     isActive: true,
//   }).sort({ lastMessageTime: -1 });
  
//   console.log('📊 Found chats:', chats.length);

//   // Get last message and unread count for each chat
//   const chatsWithDetails = await Promise.all(
//     chats.map(async (chat) => {
//       // Get last message
//       const lastMessage = await Message.findOne({ chatId: chat._id })
//         .sort({ createdAt: -1 })
//         .limit(1);
      
//       // Get unread count
//       const unreadCount = await Message.countDocuments({
//         chatId: chat._id,
//         recipientId: req.user._id,
//         read: false,
//         senderId: { $ne: req.user._id }
//       });
      
//       // Get other participant info - FIXED
//       const otherParticipantId = chat.participants.find(p => p.toString() !== req.user._id.toString());
//       let otherNickname = 'Anonymous';
//       let isOtherOnline = false;
      
//       if (otherParticipantId) {
//         // TRY to get from participantNicknames first
//         if (chat.participantNicknames && chat.participantNicknames[otherParticipantId.toString()]) {
//           otherNickname = chat.participantNicknames[otherParticipantId.toString()];
//           console.log(`✅ Nickname from chat.participantNicknames: ${otherNickname}`);
//         } else {
//           // If not found, fetch from User model
//           const otherUser = await User.findById(otherParticipantId);
//           if (otherUser) {
//             otherNickname = otherUser.nickname || otherUser.username || 'Anonymous';
//             console.log(`✅ Nickname from User model: ${otherNickname}`);
            
//             // ALSO update the chat's participantNicknames for future
//             if (!chat.participantNicknames) chat.participantNicknames = {};
//             chat.participantNicknames[otherParticipantId.toString()] = otherNickname;
//             await chat.save();
//             console.log(`✅ Updated chat participantNicknames`);
//           }
//         }
        
//         isOtherOnline = await User.findById(otherParticipantId).select('isOnline').then(u => u?.isOnline || false);
//       }
      
//       return {
//         _id: chat._id,
//         participants: chat.participants,
//         participantNicknames: chat.participantNicknames,
//         expiresAt: chat.expiresAt,
//         isActive: chat.isActive,
//         lastMessage: lastMessage?.content || chat.lastMessage || 'No messages yet',
//         lastMessageTime: lastMessage?.createdAt || chat.lastMessageTime,
//         createdAt: chat.createdAt,
//         unreadCount: unreadCount,
//         isOnline: isOtherOnline,
//         otherParticipantId: otherParticipantId,
//         otherParticipantNickname: otherNickname  // ✅ CRITICAL: Send this
//       };
//     })
//   );

//   res.status(200).json({
//     success: true,
//     chats: chatsWithDetails,
//   });
// });


export const getMyChats = catchAsyncError(async (req, res, next) => {
  console.log('🔍 Fetching chats for user:', req.user._id);
  
  const chats = await Chat.find({
    participants: req.user._id,
    isActive: true,
  }).sort({ lastMessageTime: -1 });
  
  console.log('📊 Found chats:', chats.length);

  const chatsWithDetails = await Promise.all(
    chats.map(async (chat) => {
      const lastMessage = await Message.findOne({ chatId: chat._id })
        .sort({ createdAt: -1 })
        .limit(1);
      
      const unreadCount = await Message.countDocuments({
        chatId: chat._id,
        recipientId: req.user._id,
        read: false,
        senderId: { $ne: req.user._id }
      });
      
      const otherParticipantId = chat.participants.find(p => p.toString() !== req.user._id.toString());
      let otherNickname = 'Anonymous';
      let otherProfilePicture = '';
      let isOtherOnline = false;
      
      if (otherParticipantId) {
        // First try to get from chat's stored data
        if (chat.participantNicknames && chat.participantNicknames.get(otherParticipantId.toString())) {
          otherNickname = chat.participantNicknames.get(otherParticipantId.toString());
        }
        if (chat.participantProfilePictures && chat.participantProfilePictures.get(otherParticipantId.toString())) {
          otherProfilePicture = chat.participantProfilePictures.get(otherParticipantId.toString());
        }
        
        // If not found in chat, fetch from User model
        if (otherNickname === 'Anonymous' || !otherProfilePicture) {
          const otherUser = await User.findById(otherParticipantId);
          if (otherUser) {
            otherNickname = otherUser.nickname || 'Anonymous';
            otherProfilePicture = otherUser.profilePicture || '';
            isOtherOnline = otherUser.isOnline || false;
            
            // Update chat with latest info
            if (!chat.participantNicknames) chat.participantNicknames = new Map();
            if (!chat.participantProfilePictures) chat.participantProfilePictures = new Map();
            chat.participantNicknames.set(otherParticipantId.toString(), otherNickname);
            chat.participantProfilePictures.set(otherParticipantId.toString(), otherProfilePicture);
            await chat.save();
          }
        } else {
          // Get online status from User model
          const otherUser = await User.findById(otherParticipantId).select('isOnline');
          isOtherOnline = otherUser?.isOnline || false;
        }
      }
      
      return {
        _id: chat._id,
        participants: chat.participants,
        participantNicknames: Object.fromEntries(chat.participantNicknames || new Map()),
        participantProfilePictures: Object.fromEntries(chat.participantProfilePictures || new Map()),
        expiresAt: chat.expiresAt,
        isActive: chat.isActive,
        lastMessage: lastMessage?.content || chat.lastMessage || 'No messages yet',
        lastMessageTime: lastMessage?.createdAt || chat.lastMessageTime,
        createdAt: chat.createdAt,
        unreadCount: unreadCount,
        isOnline: isOtherOnline,
        otherParticipantId: otherParticipantId,
        otherParticipantNickname: otherNickname,
        otherParticipantProfilePicture: otherProfilePicture,
      };
    })
  );

  res.status(200).json({
    success: true,
    chats: chatsWithDetails,
  });
});

/**
 * Get messages for a specific chat
 * GET /api/chat/:chatId/messages
 */
// export const getChatMessages = catchAsyncError(async (req, res, next) => {
//   const { chatId } = req.params;
//   console.log('💬 Fetching messages for chat:', chatId, 'user:', req.user._id);

//   const chat = await Chat.findById(chatId);

//   if (!chat) {
//     console.log('❌ Chat not found:', chatId);
//     return next(new ErrorHandler("Chat not found", 404));
//   }

//   // Verify user is a participant
//   if (!chat.participants.includes(req.user._id)) {
//     return next(new ErrorHandler("Unauthorized access to chat", 403));
//   }

//   // Check if chat has expired
//   if (new Date() > chat.expiresAt) {
//     chat.isActive = false;
//     await chat.save();
//     return next(new ErrorHandler("This chat has expired", 410));
//   }

//   const messages = await Message.find({ chatId })
//     .populate('senderId', 'nickname')
//     .sort({ createdAt: 1 })
//     .select('senderId senderNickname content createdAt read');
//   console.log('📨 Messages found:', messages.length);

//   console.log('📨 Messages found:', messages.length);

//   res.status(200).json({
//     success: true,
//     chat,
//     messages,
//   });
// });







export const getChatMessages = catchAsyncError(async (req, res, next) => {
  const { chatId } = req.params;
  console.log('💬 Fetching messages for chat:', chatId, 'user:', req.user._id);

  const chat = await Chat.findById(chatId);

  if (!chat) {
    console.log('❌ Chat not found:', chatId);
    return next(new ErrorHandler("Chat not found", 404));
  }

  if (!chat.participants.includes(req.user._id)) {
    return next(new ErrorHandler("Unauthorized access to chat", 403));
  }

  if (new Date() > chat.expiresAt) {
    chat.isActive = false;
    await chat.save();
    return next(new ErrorHandler("This chat has expired", 410));
  }

  const messages = await Message.find({ chatId })
    .sort({ createdAt: 1 })
    .select('senderId senderNickname content createdAt read delivered');

  // Enrich messages with profile pictures
  const enrichedMessages = await Promise.all(
    messages.map(async (msg) => {
      let profilePicture = '';
      if (chat.participantProfilePictures) {
        profilePicture = chat.participantProfilePictures.get(msg.senderId.toString()) || '';
      }
      if (!profilePicture) {
        const sender = await User.findById(msg.senderId).select('profilePicture');
        profilePicture = sender?.profilePicture || '';
      }
      return {
        _id: msg._id,
        senderId: msg.senderId,
        senderNickname: msg.senderNickname,
        content: msg.content,
        createdAt: msg.createdAt,
        read: msg.read,
        delivered: msg.delivered,
        profilePicture: profilePicture,
      };
    })
  );

  res.status(200).json({
    success: true,
    chat,
    messages: enrichedMessages,
  });
});



/**
 * Send a message in a chat (HTTP fallback, Socket.io is primary)
 * POST /api/chat/:chatId/message
 */
export const sendMessage = catchAsyncError(async (req, res, next) => {
  const { chatId } = req.params;
  const { content } = req.body;

  if (!content || content.trim().length === 0) {
    return next(new ErrorHandler("Message content is required", 400));
  }

  const chat = await Chat.findById(chatId);

  if (!chat || !chat.isActive) {
    return next(new ErrorHandler("Chat not found or expired", 404));
  }

  if (!chat.participants.includes(req.user._id)) {
    return next(new ErrorHandler("Unauthorized", 403));
  }

  const user = await User.findById(req.user._id);

  const message = await Message.create({
    chatId,
    senderId: req.user._id,
    content: content.trim(),
    senderNickname: user.nickname,
    expiresAt: chat.expiresAt,
  });

  // Update chat last message
  chat.lastMessage = content.trim();
  chat.lastMessageTime = new Date();
  await chat.save();

  res.status(201).json({
    success: true,
    message,
  });
});

/**
 * Delete/expire a chat manually
 * DELETE /api/chat/:chatId
 */
export const deleteChat = catchAsyncError(async (req, res, next) => {
  const { chatId } = req.params;

  const chat = await Chat.findById(chatId);

  if (!chat) {
    return next(new ErrorHandler("Chat not found", 404));
  }

  if (!chat.participants.includes(req.user._id)) {
    return next(new ErrorHandler("Unauthorized", 403));
  }

  chat.isActive = false;
  await chat.save();

  // Also delete associated messages immediately
  await Message.deleteMany({ chatId });

  res.status(200).json({
    success: true,
    message: "Chat deleted successfully",
  });
});












// controllers/chatController.js
export const getUnreadCounts = catchAsyncError(async (req, res, next) => {
  const userId = req.user._id;
  
  // ✅ Direct count of unread messages where this user is recipient
  const unreadMessages = await Message.aggregate([
    {
      $match: {
        recipientId: userId,
        read: false,
        senderId: { $ne: userId }
      }
    },
    {
      $group: {
        _id: "$chatId",
        count: { $sum: 1 }
      }
    }
  ]);
  
  const unreadCounts = {};
  unreadMessages.forEach(item => {
    unreadCounts[item._id] = item.count;
  });
  
  res.status(200).json({
    success: true,
    counts: unreadCounts
  });
});








// controllers/chatController.js - Add this new function

/**
 * Delete a single message
 * DELETE /api/chat/:chatId/messages/:messageId
 */
export const deleteMessage = catchAsyncError(async (req, res, next) => {
  const { chatId, messageId } = req.params;
  const userId = req.user._id;

  // Find the message
  const message = await Message.findById(messageId);

  if (!message) {
    return next(new ErrorHandler("Message not found", 404));
  }

  // Verify message belongs to the chat
  if (message.chatId.toString() !== chatId) {
    return next(new ErrorHandler("Message does not belong to this chat", 400));
  }

  // Verify user is the sender of the message
  if (message.senderId.toString() !== userId.toString()) {
    return next(new ErrorHandler("You can only delete your own messages", 403));
  }

  // Check if chat is still active
  const chat = await Chat.findById(chatId);
  if (!chat || !chat.isActive) {
    return next(new ErrorHandler("Chat is no longer active", 400));
  }

  // Delete the message
  await Message.findByIdAndDelete(messageId);

  // Update last message in chat if this was the last message
  const lastMessage = await Message.findOne({ chatId })
    .sort({ createdAt: -1 })
    .limit(1);

  if (lastMessage) {
    chat.lastMessage = lastMessage.content;
    chat.lastMessageTime = lastMessage.createdAt;
  } else {
    chat.lastMessage = "No messages yet";
    chat.lastMessageTime = chat.createdAt;
  }
  await chat.save();

  res.status(200).json({
    success: true,
    message: "Message deleted successfully"
  });
});