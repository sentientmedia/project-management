import { Router } from "express";
import {
  getFocusSessions,
  startFocusSession,
  endFocusSession,
  getActiveSession,
  getFocusStats,
  updateFocusSession,
} from "../controllers/focusSessionController";

const router = Router();

router.get("/:userId", getFocusSessions);
router.post("/start", startFocusSession);
router.put("/:sessionId/end", endFocusSession);
router.get("/:userId/active", getActiveSession);
router.get("/:userId/stats", getFocusStats);
router.patch("/:sessionId", updateFocusSession);

export default router;
