// import { catchAsyncError } from '../middleware/catchAsyncError.js';
// import User from '../models/userModel.js';
// import ErrorHandler from '../middleware/error.js';
// import { sendToken } from '../utils/sendToken.js';

// /**
//  * Setup anonymous profile (nickname, gender, location) after email verification
//  * POST /api/user/setup-profile
//  */
// export const setupProfile = catchAsyncError(async (req, res, next) => {
//   const { gender } = req.body;

//   if (!gender) {
//     return next(new ErrorHandler('Gender required', 400));
//   }

//   const user = await User.findById(req.user._id);

//   if (user.nickname) {
//     return next(new ErrorHandler('Profile already setup', 400));
//   }

//   // 🔥 AUTO GENERATE NICKNAME
//   const randomNum = Math.floor(1000 + Math.random() * 9000);
//   const nickname = `${gender}_${randomNum}`;

//   user.gender = gender;
//   user.nickname = nickname;

//   await user.save();

//   res.status(200).json({
//     success: true,
//     user
//   });
// });

// /**
//  * Get current user profile
//  * GET /api/user/profile
//  */
// export const getProfile = catchAsyncError(async (req, res, next) => {
//   const user = await User.findById(req.user._id).select('-password');
//   res.status(200).json({
//     success: true,
//     user
//   });
// });

// /**
//  * Update online status and last active
//  * PATCH /api/user/online-status
//  */
// export const updateOnlineStatus = catchAsyncError(async (req, res, next) => {
//   const { isOnline, latitude, longitude } = req.body;

//   const user = await User.findByIdAndUpdate(
//     req.user._id,
//     {
//       isOnline: isOnline !== undefined ? isOnline : true,
//       lastActive: new Date(),
//       ...(latitude !== undefined && longitude !== undefined && {
//         location: {
//           type: 'Point',
//           coordinates: [longitude, latitude]
//         }
//       })
//     },
//     { new: true }
//   ).select('-password');

//   res.status(200).json({
//     success: true,
//     user
//   });
// });

// backend/src/controllers/userProfileController.js
import { catchAsyncError } from '../middleware/catchAsyncError.js';
import User from '../models/userModel.js';
import ErrorHandler from '../middleware/error.js';
import { sendToken } from '../utils/sendToken.js';
import cloudinary from '../config/cloudinary.js';

// Nickname suggestions arrays
const adjectives = [
  'Happy', 'Clever', 'Brave', 'Silly', 'Calm', 'Witty', 'Swift', 'Bold',
  'Bright', 'Cool', 'Daring', 'Eager', 'Fancy', 'Gentle', 'Jolly', 'Kind',
  'Lively', 'Merry', 'Nice', 'Proud', 'Quiet', 'Sassy', 'Tidy', 'Vivid',
  'Warm', 'Zesty', 'Cosmic', 'Dizzy', 'Fuzzy', 'Magic', 'Pixel', 'Retro',
  'Sunny', 'Tiny', 'Wild', 'Amber', 'Azure', 'Coral', 'Crimson', 'Emerald',
  'Golden', 'Indigo', 'Ivory', 'Jade', 'Lemon', 'Lime', 'Mauve', 'Olive',
  'Pearl', 'Rose', 'Ruby', 'Sage', 'Teal', 'Violet', 'Aqua', 'Blush',
  'Mystic', 'Shadow', 'Phantom', 'Silent', 'Rapid', 'Fierce', 'Gentle', 'Lucky'
];

const nouns = [
  'Tiger', 'Fox', 'Panda', 'Bear', 'Wolf', 'Lion', 'Eagle', 'Hawk',
  'Owl', 'Raven', 'Dolphin', 'Whale', 'Seal', 'Otter', 'Deer', 'Fawn',
  'Hare', 'Lynx', 'Moose', 'Newt', 'Orca', 'Puma', 'Quail', 'Swan',
  'Turtle', 'Viper', 'Wombat', 'Yak', 'Zebra', 'Dragon', 'Phoenix', 'Griffin',
  'Unicorn', 'Pegasus', 'Kraken', 'Yeti', 'Sprite', 'Goblin', 'Elf', 'Dwarf',
  'Gnome', 'Troll', 'Fairy', 'Pixie', 'Nymph', 'Ghost', 'Shadow', 'Phantom',
  'Spirit', 'Wisp', 'Star', 'Moon', 'Sun', 'Comet', 'Nova', 'Nebula',
  'Galaxy', 'Quasar', 'Meteor', 'Asteroid', 'Planet', 'Orbit', 'Cosmos', 'Void',
  'Warrior', 'Mage', 'Rogue', 'Knight', 'Wizard', 'Hunter', 'Ranger', 'Paladin'
];

/**
 * Generate unique nickname suggestions
 * GET /api/user/nickname-suggestions
 */
export const getNicknameSuggestions = catchAsyncError(async (req, res, next) => {
  const suggestions = [];
  const existingNicknames = await User.find({}, 'nickname').lean();
  const existingSet = new Set(existingNicknames.map(u => u.nickname));

  // Generate 10 unique suggestions
  while (suggestions.length < 10) {
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const num = Math.floor(Math.random() * 1000);
    const nickname = `${adj}${noun}${num}`;
    
    if (!existingSet.has(nickname) && !suggestions.includes(nickname)) {
      suggestions.push(nickname);
    }
  }

  res.status(200).json({
    success: true,
    suggestions
  });
});

/**
 * Check if nickname is available
 * GET /api/user/check-nickname/:nickname
 */
export const checkNicknameAvailability = catchAsyncError(async (req, res, next) => {
  const { nickname } = req.params;
  
  const existingUser = await User.findOne({ nickname });
  
  res.status(200).json({
    success: true,
    available: !existingUser,
    message: existingUser ? 'Nickname already taken' : 'Nickname available'
  });
});

/**
 * Update user profile (nickname and profile picture)
 * PUT /api/user/update-profile
 */
export const updateProfile = catchAsyncError(async (req, res, next) => {
  const { nickname } = req.body;
  const userId = req.user._id;

  // Check if nickname is provided and valid
  if (nickname) {
    // Validate nickname length
    if (nickname.length < 3 || nickname.length > 20) {
      return next(new ErrorHandler('Nickname must be between 3 and 20 characters', 400));
    }
    
    // Check if nickname contains only allowed characters
    const nicknameRegex = /^[a-zA-Z0-9_]+$/;
    if (!nicknameRegex.test(nickname)) {
      return next(new ErrorHandler('Nickname can only contain letters, numbers, and underscores', 400));
    }
    
    // Check if nickname is already taken (excluding current user)
    const existingUser = await User.findOne({ 
      nickname, 
      _id: { $ne: userId } 
    });
    
    if (existingUser) {
      return next(new ErrorHandler('Nickname already taken', 400));
    }
  }

  const user = await User.findById(userId);
  
  if (nickname) {
    user.nickname = nickname;
  }
  
  await user.save();

  res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      nickname: user.nickname,
      gender: user.gender,
      email: user.email,
      profilePicture: user.profilePicture,
      isOnline: user.isOnline
    },
    message: 'Profile updated successfully'
  });
});

/**
 * Upload profile picture
 * POST /api/user/upload-profile-picture
 */
export const uploadProfilePicture = catchAsyncError(async (req, res, next) => {
  if (!req.file) {
    return next(new ErrorHandler('Please upload an image file', 400));
  }

  try {
    // Convert buffer to base64
    const b64 = Buffer.from(req.file.buffer).toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${b64}`;
    
    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(dataURI, {
      folder: 'nearbychat/profiles',
      transformation: [
        { width: 500, height: 500, crop: 'fill', gravity: 'face' },
        { quality: 'auto' }
      ]
    });
    
    // Update user's profile picture
    const user = await User.findById(req.user._id);
    user.profilePicture = result.secure_url;
    await user.save();
    
    res.status(200).json({
      success: true,
      profilePicture: result.secure_url,
      message: 'Profile picture updated successfully'
    });
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    return next(new ErrorHandler('Failed to upload image', 500));
  }
});

/**
 * Remove profile picture
 * DELETE /api/user/remove-profile-picture
 */
export const removeProfilePicture = catchAsyncError(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  
  // Delete from Cloudinary if exists
  if (user.profilePicture) {
    const publicId = user.profilePicture.split('/').slice(-2).join('/').split('.')[0];
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      console.error('Cloudinary delete error:', err);
    }
  }
  
  user.profilePicture = '';
  await user.save();
  
  res.status(200).json({
    success: true,
    message: 'Profile picture removed successfully'
  });
});

/**
 * Setup anonymous profile (nickname, gender)
 * POST /api/user/setup-profile
 */
export const setupProfile = catchAsyncError(async (req, res, next) => {
  const { gender } = req.body;

  if (!gender) {
    return next(new ErrorHandler('Gender required', 400));
  }

  const user = await User.findById(req.user._id);

  if (user.nickname) {
    return next(new ErrorHandler('Profile already setup', 400));
  }

  // Generate unique nickname
  let nickname = '';
  let isUnique = false;
  let attempts = 0;
  
  while (!isUnique && attempts < 20) {
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const num = Math.floor(Math.random() * 10000);
    nickname = `${adj}${noun}${num}`;
    
    const existing = await User.findOne({ nickname });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }

  user.gender = gender;
  user.nickname = nickname;

  await user.save();

  res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      nickname: user.nickname,
      gender: user.gender,
      email: user.email,
      profilePicture: user.profilePicture
    }
  });
});

/**
 * Get current user profile
 * GET /api/user/profile
 */
export const getProfile = catchAsyncError(async (req, res, next) => {
  const user = await User.findById(req.user._id).select('-password');
  res.status(200).json({
    success: true,
    user
  });
});

/**
 * Update online status and last active
 * PATCH /api/user/online-status
 */
export const updateOnlineStatus = catchAsyncError(async (req, res, next) => {
  const { isOnline, latitude, longitude } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      isOnline: isOnline !== undefined ? isOnline : true,
      lastActive: new Date(),
      ...(latitude !== undefined && longitude !== undefined && {
        location: {
          type: 'Point',
          coordinates: [longitude, latitude]
        }
      })
    },
    { new: true }
  ).select('-password');

  res.status(200).json({
    success: true,
    user
  });
});



// backend/src/controllers/userProfileController.js
// Add this function at the end of the file

/**
 * Get user by ID (for other users' profiles)
 * GET /api/user/profile/:userId
 */
export const getUserById = catchAsyncError(async (req, res, next) => {
  const { userId } = req.params;
  
  console.log('📸 Fetching user by ID:', userId);
  
  const user = await User.findById(userId).select('nickname gender profilePicture isOnline lastActive');
  
  if (!user) {
    return next(new ErrorHandler("User not found", 404));
  }
  
  console.log('📸 User found:', {
    id: user._id,
    nickname: user.nickname,
    profilePicture: user.profilePicture
  });
  
  res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      nickname: user.nickname,
      gender: user.gender,
      profilePicture: user.profilePicture || null,
      isOnline: user.isOnline || false,
      lastActive: user.lastActive
    }
  });
});