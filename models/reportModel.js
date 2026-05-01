// import mongoose from "mongoose";

// const reportSchema = new mongoose.Schema({
//   reporterId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true,
//   },
//   reportedId: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: true,
//   },
//   reason: {
//     type: String,
//     required: true,
//     enum: ['harassment', 'spam', 'inappropriate', 'other'],
//   },
//   description: {
//     type: String,
//     maxlength: 500,
//   },
//   createdAt: {
//     type: Date,
//     default: Date.now,
//   },
//   status: {
//     type: String,
//     enum: ['pending', 'reviewed', 'resolved'],
//     default: 'pending',
//   },
// });

// const Report = mongoose.model("Report", reportSchema);
// export default Report;

// backend/src/models/reportModel.js
import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  reporterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  reportedId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  reason: {
    type: String,
    required: true,
    enum: ['harassment', 'spam', 'inappropriate', 'other'],
  },
  description: {
    type: String,
    maxlength: 500,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
    default: 'pending',
  },
  adminNote: {
    type: String,
    default: '',
  },
});

// ✅ Add unique compound index to prevent duplicate reports
// A user can only report another user once
reportSchema.index({ reporterId: 1, reportedId: 1 }, { unique: true });

const Report = mongoose.model("Report", reportSchema);
export default Report;