// import mongoose from "mongoose";

// const messageSchema = new mongoose.Schema({
//   chatId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Chat',
//     required: true,
//     index: true,
//   },
//   senderId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true,
//   },
//   // Encrypted or plain message content
//   content: {
//     type: String,
//     required: true,
//   },
//   // Anonymous sender nickname at time of sending
//   senderNickname: {
//     type: String,
//     required: true,
//   },
//   createdAt: {
//     type: Date,
//     default: Date.now,
//   },
//   expiresAt: {
//     type: Date,
//     required: true,
//   },
//   read: {
//     type: Boolean,
//     default: false,
//   },
//    delivered: {  
//     type: Boolean,
//     default: false,
//   },
  
// });

// // Index for auto-deletion
// messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// const Message = mongoose.model("Message", messageSchema);
// export default Message;




// models/messageModel.js
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: true,
    index: true,
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  recipientId: {  // ✅ ADD THIS
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  senderNickname: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  read: {
    type: Boolean,
    default: false,
  },
  delivered: {  // ✅ ADD THIS
    type: Boolean,
    default: false,
  },
});

// Index for auto-deletion
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// Index for faster queries
messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ recipientId: 1, read: 1 });

const Message = mongoose.model("Message", messageSchema);
export default Message;