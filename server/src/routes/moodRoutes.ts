import { Router } from "express";
import {
  getMoodLogs,
  createMoodLog,
  getMoodStats,
  deleteMoodLog,
} from "../controllers/moodController";

const router = Router();

router.get("/:userId", getMoodLogs);
router.post("/", createMoodLog);
router.get("/:userId/stats", getMoodStats);
router.delete("/:id", deleteMoodLog);

export default router;
