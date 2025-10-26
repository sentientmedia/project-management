import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Get user personalization settings
export const getPersonalization = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;

  try {
    const personalization = await prisma.userPersonalization.findUnique({
      where: {
        userId: Number(userId),
      },
    });

    if (!personalization) {
      res.status(404).json({ message: "Personalization settings not found" });
      return;
    }

    res.json(personalization);
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error retrieving personalization: ${error.message}`,
      });
  }
};

// Create or update user personalization settings
export const upsertPersonalization = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const personalizationData = req.body;

  try {
    const personalization = await prisma.userPersonalization.upsert({
      where: {
        userId: Number(userId),
      },
      update: personalizationData,
      create: {
        userId: Number(userId),
        ...personalizationData,
      },
    });

    res.json(personalization);
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error updating personalization: ${error.message}`,
      });
  }
};

// Update specific personalization field
export const updatePersonalizationField = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const updates = req.body;

  try {
    const personalization = await prisma.userPersonalization.update({
      where: {
        userId: Number(userId),
      },
      data: updates,
    });

    res.json(personalization);
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error updating personalization field: ${error.message}`,
      });
  }
};

// Get MBTI-based task recommendations
export const getMBTIRecommendations = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;

  try {
    const personalization = await prisma.userPersonalization.findUnique({
      where: {
        userId: Number(userId),
      },
    });

    if (!personalization || !personalization.mbtiType) {
      res.json({
        recommendations: {
          taskView: "list",
          planningStyle: "flexible",
          message: "Complete your MBTI assessment for personalized recommendations",
        },
      });
      return;
    }

    // MBTI-based recommendations
    const mbti = personalization.mbtiType;
    const recommendations: any = {
      mbtiType: mbti,
    };

    // Judging vs Perceiving (task structure preference)
    if (mbti.includes("J")) {
      recommendations.taskView = "timeline";
      recommendations.planningStyle = "structured";
      recommendations.reminderStyle = "scheduled";
      recommendations.tip = "Your Judging preference suggests you thrive with planned schedules and deadlines.";
    } else {
      recommendations.taskView = "board";
      recommendations.planningStyle = "flexible";
      recommendations.reminderStyle = "gentle";
      recommendations.tip = "Your Perceiving preference suggests you work best with flexibility and adaptive planning.";
    }

    // Thinking vs Feeling (motivation style)
    if (mbti.includes("T")) {
      recommendations.motivationStyle = "achievement";
      recommendations.feedbackStyle = "analytical";
    } else {
      recommendations.motivationStyle = "values-based";
      recommendations.feedbackStyle = "encouraging";
    }

    // Introversion vs Extraversion (body doubling)
    if (mbti.includes("I")) {
      recommendations.bodyDoubling = false;
      recommendations.collaborationStyle = "solo";
    } else {
      recommendations.bodyDoubling = true;
      recommendations.collaborationStyle = "team";
    }

    // Sensing vs Intuition (task detail level)
    if (mbti.includes("S")) {
      recommendations.taskDetailLevel = "detailed";
      recommendations.breakdownSuggestion = "step-by-step";
    } else {
      recommendations.taskDetailLevel = "big-picture";
      recommendations.breakdownSuggestion = "goal-oriented";
    }

    res.json({ recommendations });
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error getting MBTI recommendations: ${error.message}`,
      });
  }
};

// Initialize default personalization for new user
export const initializePersonalization = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.body;

  try {
    const existingPersonalization = await prisma.userPersonalization.findUnique(
      {
        where: {
          userId: Number(userId),
        },
      }
    );

    if (existingPersonalization) {
      res.json(existingPersonalization);
      return;
    }

    const newPersonalization = await prisma.userPersonalization.create({
      data: {
        userId: Number(userId),
        // Defaults are set in schema
      },
    });

    res.status(201).json(newPersonalization);
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error initializing personalization: ${error.message}`,
      });
  }
};
