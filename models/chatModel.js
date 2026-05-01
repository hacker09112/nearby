// import mongoose from "mongoose";

// const chatSchema = new mongoose.Schema({
//   participants: [{
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true,
//   }],
//   // Anonymous nicknames for display in chat
//   participantNicknames: {
//     type: Map,
//     of: String,
//   },
//   createdAt: {
//     type: Date,
//     default: Date.now,
//   },
//   expiresAt: {
//     type: Date,
//     required: true,
//   },
//   isActive: {
//     type: Boolean,
//     default: true,
//   },
//   lastMessage: {
//     type: String,
//     default: '',
//   },
//   lastMessageTime: {
//     type: Date,
//     default: Date.now,
//   },
// });

// // Index for auto-deletion queries
// chatSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// const Chat = mongoose.model("Chat", chatSchema);
// export default Chat;

import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  // Anonymous nicknames for display in chat
  participantNicknames: {
    type: Map,
    of: String,
  },
  // ✅ New: Store profile pictures for participants
  participantProfilePictures: {
    type: Map,
    of: String,
    default: new Map(),
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastMessage: {
    type: String,
    default: '',
  },
  lastMessageTime: {
    type: Date,
    default: Date.now,
  },
});

// Index for auto-deletion queries
chatSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Chat = mongoose.model("Chat", chatSchema);
export default Chat;