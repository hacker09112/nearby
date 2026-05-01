// import { catchAsyncError } from '../middleware/catchAsyncError.js';
// import User from '../models/userModel.js';
// import ErrorHandler from '../middleware/error.js';

// /**
//  * Update user's current location
//  * POST /api/location/update
//  */
// export const updateLocation = catchAsyncError(async (req, res, next) => {
//   const { latitude, longitude } = req.body;

//   if (latitude === undefined || longitude === undefined) {
//     return next(new ErrorHandler("Latitude and longitude are required", 400));
//   }

//   if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
//     return next(new ErrorHandler("Invalid coordinates", 400));
//   }

//   const user = await User.findById(req.user._id);

//   user.location = {
//     type: 'Point',
//     coordinates: [longitude, latitude],
//   };
//   user.lastActive = new Date();
//   user.isOnline = true;

//   await user.save();

//   res.status(200).json({
//     success: true,
//     message: "Location updated successfully",
//   });
// });

// /**
//  * Find nearby users within 500 meters
//  * GET /api/location/nearby
//  */
// export const findNearbyUsers = catchAsyncError(async (req, res, next) => {
//   const user = await User.findById(req.user._id);

//   if (!user.location || user.location.coordinates[0] === 0 && user.location.coordinates[1] === 0) {
//     return next(new ErrorHandler("Please update your location first", 400));
//   }

//   const [longitude, latitude] = user.location.coordinates;

//   // Find users within 500 meters, excluding self and blocked users
//   const blockedUsers = user.blockedUsers.map(id => id.toString());

//   const nearbyUsers = await User.find({
//     _id: { $ne: user._id, $nin: blockedUsers },
//     isOnline: true,
//     nickname: { $exists: true, $ne: null },
//     location: {
//       $nearSphere: {
//         $geometry: {
//           type: "Point",
//           coordinates: [longitude, latitude],
//         },
//         $maxDistance: 500, // 500 meters
//       },
//     },
//   }).select('_id nickname gender lastActive');

//   // Add approximate distance (don't expose exact coordinates)
//   const usersWithDistance = nearbyUsers.map(nearbyUser => {
//     // Calculate approximate distance in meters using Haversine formula
//     const R = 6371000; // Earth's radius in meters
//     const dLat = (nearbyUser.location.coordinates[1] - latitude) * Math.PI / 180;
//     const dLon = (nearbyUser.location.coordinates[0] - longitude) * Math.PI / 180;
//     const a =
//       Math.sin(dLat / 2) * Math.sin(dLat / 2) +
//       Math.cos(latitude * Math.PI / 180) *
//       Math.cos(nearbyUser.location.coordinates[1] * Math.PI / 180) *
//       Math.sin(dLon / 2) * Math.sin(dLon / 2);
//     const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
//     const distance = Math.round(R * c);

//     return {
//       _id: nearbyUser._id,
//       nickname: nearbyUser.nickname,
//       gender: nearbyUser.gender,
//       lastActive: nearbyUser.lastActive,
//       distance: `${distance}m`,
//     };
//   });

//   res.status(200).json({
//     success: true,
//     count: usersWithDistance.length,
//     users: usersWithDistance,
//   });
// });

import { catchAsyncError } from '../middleware/catchAsyncError.js';
import User from '../models/userModel.js';
import ErrorHandler from '../middleware/error.js';

/**
 * Update user's current location
 * POST /api/location/update
 */
export const updateLocation = catchAsyncError(async (req, res, next) => {
  const { latitude, longitude } = req.body;

  if (latitude === undefined || longitude === undefined) {
    return next(new ErrorHandler("Latitude and longitude are required", 400));
  }

  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return next(new ErrorHandler("Invalid coordinates", 400));
  }

  const user = await User.findById(req.user._id);

  user.location = {
    type: 'Point',
    coordinates: [longitude, latitude],
  };
  user.lastActive = new Date();
  user.isOnline = true;

  await user.save();

  res.status(200).json({
    success: true,
    message: "Location updated successfully",
  });
});

/**
 * Find nearby users within 500 meters
 * GET /api/location/nearby
 */
export const findNearbyUsers = catchAsyncError(async (req, res, next) => {
  const user = await User.findById(req.user._id);

  // Check if user has location
  if (!user.location || !user.location.coordinates || user.location.coordinates.length < 2) {
    return next(new ErrorHandler("Please update your location first", 400));
  }

  const [longitude, latitude] = user.location.coordinates;

  // Find users within 500 meters, excluding self and blocked users
  const blockedUsers = user.blockedUsers.map(id => id.toString());

  // ✅ FIXED: Only get users who have valid location data
  const nearbyUsers = await User.find({
    _id: { $ne: user._id, $nin: blockedUsers },
    isOnline: true,
    nickname: { $exists: true, $ne: null },
    // ✅ Only get users with valid location coordinates
    'location.coordinates': { $exists: true, $ne: null },
    'location.coordinates.0': { $exists: true }, // longitude exists
    'location.coordinates.1': { $exists: true }, // latitude exists
    location: {
      $nearSphere: {
        $geometry: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
        $maxDistance: 500, // 500 meters
      },
    },
  }).select('_id nickname gender lastActive location profilePicture');

  // ✅ FIXED: Filter and map users with safe coordinate access
  const usersWithDistance = nearbyUsers
    .filter(nearbyUser => {
      // Ensure the user has valid coordinates
      return nearbyUser.location && 
             nearbyUser.location.coordinates && 
             nearbyUser.location.coordinates.length >= 2 &&
             nearbyUser.location.coordinates[0] !== null &&
             nearbyUser.location.coordinates[1] !== null;
    })
    .map(nearbyUser => {
      try {
        // Safely extract coordinates
        const userLng = nearbyUser.location.coordinates[0];
        const userLat = nearbyUser.location.coordinates[1];
        
        // Calculate approximate distance in meters using Haversine formula
        const R = 6371000; // Earth's radius in meters
        const dLat = (userLat - latitude) * Math.PI / 180;
        const dLon = (userLng - longitude) * Math.PI / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(latitude * Math.PI / 180) *
          Math.cos(userLat * Math.PI / 180) *
          Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = Math.round(R * c);

        return {
          _id: nearbyUser._id,
          nickname: nearbyUser.nickname,
          gender: nearbyUser.gender,
          lastActive: nearbyUser.lastActive,
          distance: `${distance}m`,
          // ✅ Include location data for frontend
          location: nearbyUser.location,
          profilePicture: nearbyUser.profilePicture || '',
        };
      } catch (error) {
        console.error('Error calculating distance for user:', nearbyUser._id, error);
        return null;
      }
    })
    .filter(user => user !== null); // Remove any failed calculations

  res.status(200).json({
    success: true,
    count: usersWithDistance.length,
    users: usersWithDistance,
  });
});