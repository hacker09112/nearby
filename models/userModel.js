// import mongoose from "mongoose";
// import bcrypt from 'bcrypt';
// import jwt from "jsonwebtoken"

// const userSchema = new mongoose.Schema({
//   name: {
//     type: String,
//     required: true,
//   },
//   email: {
//     type: String,
//     required: [true, "Email is required"],
//     validator: {
//       validator: function (v) {
//         return /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(v);
//       },
//       message: (props) => `${props.value} is not a valid email!`,
//     },
//     unique: true,
//   },
//   password: {
//     type: String,
//     select: false,
//     required: [true, "Password is required"],
//     minlength: [6, "Password must be at least 6 characters long"],
//     maxlength: [32, "Password cannot exceed 32 characters"],
//   },
//   verified: {
//     type: Boolean,
//     default: false,
//   },
//   verificationToken:String,
//   // Anonymous profile fields
//   nickname: {
//     type: String,
//     unique: true,
//     sparse: true,
//   },
//   gender: {
//     type: String,
//     enum: ['male', 'female', 'other'],
//     default: 'other',
//   },
//   location: {
//     type: {
//       type: String,
//       enum: ['Point'],
//       default: 'Point',
//     },
//     coordinates: {
//       type: [Number], // [longitude, latitude]
//       default: [0, 0],
//     },
//   },
//   lastActive: {
//     type: Date,
//     default: Date.now,
//   },
//   isOnline: {
//     type: Boolean,
//     default: false,
//   },
//   blockedUsers: [{
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//   }],
//   createdAt: {
//     type: Date,
//     default: Date.now,
//   },
// });

// // Index for geospatial queries
// userSchema.index({ location: '2dsphere' });

// // Hash Password before saving
// userSchema.pre("save", async function () {
//   if (!this.isModified("password")) return;
//   this.password = await bcrypt.hash(this.password, 10);
// });


// // Compare Password
// userSchema.methods.comparePassword = async function(password) {
//     return await bcrypt.compare(password, this.password);
// };

// // JWT Token
// userSchema.methods.generateAuthToken = function() {
//     const token = jwt.sign({id: this._id}, process.env.JWT_SECRET_KEY,
//      {expiresIn: process.env.JWT_EXPIRE});
//     return token;
// };

// //  Generate a 5-digit verification code
// userSchema.methods.generateCode = function () {
//   const code = Math.floor(10000 + Math.random() * 90000).toString();
//   this.verificationToken = code;
//   return code;
// };



// const User = mongoose.model("User", userSchema);
// export default User;









// backend/src/models/userModel.js
import mongoose from "mongoose";
import bcrypt from 'bcrypt';
import jwt from "jsonwebtoken"

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
  },
  password: {
    type: String,
    select: false,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters long"],
  },
  verified: {
    type: Boolean,
    default: false,
  },
  verificationToken: String,
  // Anonymous profile fields
  nickname: {
    type: String,
    unique: true,
    sparse: true,
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    default: 'other',
  },
  // ✅ New: Profile picture
  profilePicture: {
    type: String,
    default: '',
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      default: [0, 0],
    },
  },
  lastActive: {
    type: Date,
    default: Date.now,
  },
  isOnline: {
    type: Boolean,
    default: false,
  },
  blockedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for geospatial queries
userSchema.index({ location: '2dsphere' });

// Hash Password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare Password
userSchema.methods.comparePassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

// JWT Token
userSchema.methods.generateAuthToken = function() {
  const token = jwt.sign({id: this._id}, process.env.JWT_SECRET_KEY,
    {expiresIn: process.env.JWT_EXPIRE});
  return token;
};

// Generate verification code
userSchema.methods.generateCode = function () {
  const code = Math.floor(10000 + Math.random() * 90000).toString();
  this.verificationToken = code;
  return code;
};

const User = mongoose.model("User", userSchema);
export default User;