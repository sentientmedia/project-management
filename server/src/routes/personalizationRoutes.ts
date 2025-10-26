import { Router } from "express";
import {
  getPersonalization,
  upsertPersonalization,
  updatePersonalizationField,
  getMBTIRecommendations,
  initializePersonalization,
} from "../controllers/personalizationController";

const router = Router();

router.get("/:userId", getPersonalization);
router.put("/:userId", upsertPersonalization);
router.patch("/:userId", updatePersonalizationField);
router.get("/:userId/mbti-recommendations", getMBTIRecommendations);
router.post("/initialize", initializePersonalization);

export default router;
