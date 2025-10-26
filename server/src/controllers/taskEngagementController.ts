import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Track task view
export const trackTaskView = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId, taskId } = req.body;

  try {
    // Check if there's an existing engagement for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingEngagement = await prisma.taskEngagement.findFirst({
      where: {
        userId: Number(userId),
        taskId: Number(taskId),
        viewedAt: {
          gte: today,
        },
      },
    });

    if (existingEngagement) {
      // Update existing engagement
      const updated = await prisma.taskEngagement.update({
        where: {
          id: existingEngagement.id,
        },
        data: {
          viewedAt: new Date(),
        },
      });
      res.json(updated);
      return;
    }

    // Create new engagement
    const engagement = await prisma.taskEngagement.create({
      data: {
        userId: Number(userId),
        taskId: Number(taskId),
      },
    });

    res.status(201).json(engagement);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error tracking task view: ${error.message}` });
  }
};

// Track task start
export const trackTaskStart = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { engagementId } = req.params;

  try {
    const engagement = await prisma.taskEngagement.update({
      where: {
        id: Number(engagementId),
      },
      data: {
        startedAt: new Date(),
      },
    });

    res.json(engagement);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error tracking task start: ${error.message}` });
  }
};

// Track task completion
export const trackTaskCompletion = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { engagementId } = req.params;
  const { engagementScore, difficultyRating, wasRewarding } = req.body;

  try {
    const engagement = await prisma.taskEngagement.findUnique({
      where: {
        id: Number(engagementId),
      },
    });

    if (!engagement) {
      res.status(404).json({ message: "Task engagement not found" });
      return;
    }

    const completedAt = new Date();
    const timeSpent = engagement.startedAt
      ? Math.floor(
          (completedAt.getTime() - engagement.startedAt.getTime()) / 1000
        )
      : 0;

    const updated = await prisma.taskEngagement.update({
      where: {
        id: Number(engagementId),
      },
      data: {
        completedAt,
        timeSpent,
        engagementScore,
        difficultyRating,
        wasRewarding: wasRewarding || false,
      },
    });

    res.json(updated);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error tracking task completion: ${error.message}` });
  }
};

// Track task postponement
export const trackTaskPostpone = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId, taskId } = req.body;

  try {
    // Find the latest engagement for this task
    const engagement = await prisma.taskEngagement.findFirst({
      where: {
        userId: Number(userId),
        taskId: Number(taskId),
      },
      orderBy: {
        viewedAt: "desc",
      },
    });

    if (!engagement) {
      res.status(404).json({ message: "Task engagement not found" });
      return;
    }

    const updated = await prisma.taskEngagement.update({
      where: {
        id: engagement.id,
      },
      data: {
        postponeCount: engagement.postponeCount + 1,
      },
    });

    res.json(updated);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error tracking task postponement: ${error.message}` });
  }
};

// Get task engagement analytics
export const getTaskEngagementAnalytics = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const { days = 30 } = req.query;

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const engagements = await prisma.taskEngagement.findMany({
      where: {
        userId: Number(userId),
        viewedAt: {
          gte: startDate,
        },
      },
      include: {
        task: true,
      },
    });

    const completed = engagements.filter((e) => e.completedAt !== null);
    const totalTimeSpent = completed.reduce((sum, e) => sum + e.timeSpent, 0);

    // Find tasks that are frequently postponed
    const postponedTasks = engagements
      .filter((e) => e.postponeCount > 2)
      .map((e) => ({
        task: e.task,
        postponeCount: e.postponeCount,
      }));

    // Find rewarding tasks
    const rewardingTasks = completed
      .filter((e) => e.wasRewarding)
      .map((e) => e.task);

    // Difficulty vs engagement correlation
    const taskPatterns = completed.map((e) => ({
      taskId: e.taskId,
      difficulty: e.difficultyRating,
      engagement: e.engagementScore,
      timeSpent: e.timeSpent,
    }));

    const analytics = {
      totalTasksViewed: engagements.length,
      totalTasksStarted: engagements.filter((e) => e.startedAt !== null).length,
      totalTasksCompleted: completed.length,
      completionRate: (completed.length / engagements.length) * 100,
      totalTimeSpent,
      averageTimePerTask: totalTimeSpent / completed.length,
      postponedTasks,
      rewardingTasks,
      taskPatterns,
      averageEngagement:
        completed
          .filter((e) => e.engagementScore !== null)
          .reduce((sum, e) => sum + (e.engagementScore || 0), 0) /
        completed.filter((e) => e.engagementScore !== null).length,
      averageDifficulty:
        completed
          .filter((e) => e.difficultyRating !== null)
          .reduce((sum, e) => sum + (e.difficultyRating || 0), 0) /
        completed.filter((e) => e.difficultyRating !== null).length,
    };

    res.json(analytics);
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error getting engagement analytics: ${error.message}`,
      });
  }
};

// Get dopamine forecast for a task
export const getDopamineForecast = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId, taskId } = req.params;

  try {
    const task = await prisma.task.findUnique({
      where: {
        id: Number(taskId),
      },
    });

    if (!task) {
      res.status(404).json({ message: "Task not found" });
      return;
    }

    // Get historical engagement for similar tasks
    const similarEngagements = await prisma.taskEngagement.findMany({
      where: {
        userId: Number(userId),
        completedAt: {
          not: null,
        },
      },
      include: {
        task: true,
      },
    });

    // Calculate dopamine forecast based on:
    // 1. Interest level of the task
    // 2. Historical engagement with similar tasks
    // 3. Difficulty vs capability
    // 4. Reward potential

    const interestScore = task.interestLevel || 3;
    const hasReward = task.completionReward ? 1.2 : 1;

    // Find similar tasks (same context type or priority)
    const similarTasks = similarEngagements.filter(
      (e) =>
        e.task.contextType === task.contextType ||
        e.task.priority === task.priority
    );

    const avgEngagement =
      similarTasks.length > 0
        ? similarTasks.reduce(
            (sum, e) => sum + (e.engagementScore || 3),
            0
          ) / similarTasks.length
        : 3;

    const dopamineScore = (interestScore * 0.4 + avgEngagement * 0.6) * hasReward;

    const forecast = {
      dopamineScore: Math.min(10, dopamineScore),
      confidence: similarTasks.length > 5 ? "high" : similarTasks.length > 2 ? "medium" : "low",
      recommendation:
        dopamineScore > 6
          ? "High dopamine potential! Good time to tackle this task."
          : dopamineScore > 4
          ? "Moderate reward expected. Consider pairing with a reward."
          : "Low dopamine forecast. Try breaking this down or adding incentives.",
      basedOn: {
        interestLevel: interestScore,
        similarTasksCompleted: similarTasks.length,
        averageEngagement: avgEngagement,
        hasCustomReward: !!task.completionReward,
      },
    };

    res.json(forecast);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error forecasting dopamine: ${error.message}` });
  }
};
