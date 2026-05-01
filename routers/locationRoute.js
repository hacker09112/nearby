import express from "express";
import { authenticateUser } from "../middleware/auth.js";
import { updateLocation, findNearbyUsers } from "../controllers/locationController.js";

const router = express.Router();

router.post("/update", authenticateUser, updateLocation);
router.get("/nearby", authenticateUser, findNearbyUsers);

export default router;

