import { Router } from "express";
import {
  createTask,
  getTasks,
  getUserTasks,
  updateTaskStatus,
  getPrioritizedTasks,
  getNextBestTask,
} from "../controllers/taskController";

const router = Router();

router.get("/", getTasks);
router.post("/", createTask);
router.patch("/:taskId/status", updateTaskStatus);
router.get("/user/:userId", getUserTasks);
// ADHD-optimized endpoints
router.post("/user/:userId/prioritized", getPrioritizedTasks);
router.get("/user/:userId/next-best", getNextBestTask);

export default router;
