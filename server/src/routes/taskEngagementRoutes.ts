import { Router } from "express";
import {
  trackTaskView,
  trackTaskStart,
  trackTaskCompletion,
  trackTaskPostpone,
  getTaskEngagementAnalytics,
  getDopamineForecast,
} from "../controllers/taskEngagementController";

const router = Router();

router.post("/view", trackTaskView);
router.put("/:engagementId/start", trackTaskStart);
router.put("/:engagementId/complete", trackTaskCompletion);
router.post("/postpone", trackTaskPostpone);
router.get("/:userId/analytics", getTaskEngagementAnalytics);
router.get("/:userId/task/:taskId/dopamine-forecast", getDopamineForecast);

export default router;
