import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Get mood logs for a user
export const getMoodLogs = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const { startDate, endDate, limit } = req.query;

  try {
    const where: any = {
      userId: Number(userId),
    };

    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = new Date(startDate as string);
      if (endDate) where.timestamp.lte = new Date(endDate as string);
    }

    const moodLogs = await prisma.moodLog.findMany({
      where,
      orderBy: {
        timestamp: "desc",
      },
      take: limit ? Number(limit) : undefined,
    });

    res.json(moodLogs);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error retrieving mood logs: ${error.message}` });
  }
};

// Create a new mood log entry
export const createMoodLog = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId, moodScore, energyLevel, stressLevel, focusLevel, notes } =
    req.body;

  try {
    const newMoodLog = await prisma.moodLog.create({
      data: {
        userId,
        moodScore,
        energyLevel,
        stressLevel,
        focusLevel,
        notes,
      },
    });

    res.status(201).json(newMoodLog);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error creating mood log: ${error.message}` });
  }
};

// Get mood statistics for a user
export const getMoodStats = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const { days = 7 } = req.query;

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const moodLogs = await prisma.moodLog.findMany({
      where: {
        userId: Number(userId),
        timestamp: {
          gte: startDate,
        },
      },
      orderBy: {
        timestamp: "desc",
      },
    });

    if (moodLogs.length === 0) {
      res.json({
        averageMood: null,
        averageEnergy: null,
        averageStress: null,
        averageFocus: null,
        totalEntries: 0,
      });
      return;
    }

    const stats = {
      averageMood:
        moodLogs.reduce((sum, log) => sum + log.moodScore, 0) /
        moodLogs.length,
      averageEnergy:
        moodLogs.reduce((sum, log) => sum + log.energyLevel, 0) /
        moodLogs.length,
      averageStress:
        moodLogs
          .filter((log) => log.stressLevel !== null)
          .reduce((sum, log) => sum + (log.stressLevel || 0), 0) /
        moodLogs.filter((log) => log.stressLevel !== null).length,
      averageFocus:
        moodLogs
          .filter((log) => log.focusLevel !== null)
          .reduce((sum, log) => sum + (log.focusLevel || 0), 0) /
        moodLogs.filter((log) => log.focusLevel !== null).length,
      totalEntries: moodLogs.length,
      logs: moodLogs,
    };

    res.json(stats);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error calculating mood stats: ${error.message}` });
  }
};

// Delete a mood log
export const deleteMoodLog = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { id } = req.params;

  try {
    await prisma.moodLog.delete({
      where: {
        id: Number(id),
      },
    });

    res.json({ message: "Mood log deleted successfully" });
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error deleting mood log: ${error.message}` });
  }
};
