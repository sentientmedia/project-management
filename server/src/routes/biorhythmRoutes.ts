import { Router } from "express";
import {
  logBiorhythmData,
  getBiorhythmPatterns,
  getTimeBasedRecommendations,
  updatePersonalizationFromBiorhythm,
  getBiorhythmData,
} from "../controllers/biorhythmController";

const router = Router();

router.post("/", logBiorhythmData);
router.get("/:userId/patterns", getBiorhythmPatterns);
router.get("/:userId/recommendations", getTimeBasedRecommendations);
router.post("/:userId/update-personalization", updatePersonalizationFromBiorhythm);
router.get("/:userId", getBiorhythmData);

export default router;
