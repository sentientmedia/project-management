import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { prioritizationEngine } from "../services/adhdPrioritizationEngine";

const prisma = new PrismaClient();

export const getTasks = async (req: Request, res: Response): Promise<void> => {
  const { projectId } = req.query;
  try {
    const tasks = await prisma.task.findMany({
      where: {
        projectId: Number(projectId),
      },
      include: {
        author: true,
        assignee: true,
        comments: true,
        attachments: true,
      },
    });
    res.json(tasks);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error retrieving tasks: ${error.message}` });
  }
};

export const createTask = async (
  req: Request,
  res: Response
): Promise<void> => {
  const {
    title,
    description,
    status,
    priority,
    tags,
    startDate,
    dueDate,
    points,
    projectId,
    authorUserId,
    assignedUserId,
  } = req.body;
  try {
    const newTask = await prisma.task.create({
      data: {
        title,
        description,
        status,
        priority,
        tags,
        startDate,
        dueDate,
        points,
        projectId,
        authorUserId,
        assignedUserId,
      },
    });
    res.status(201).json(newTask);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error creating a task: ${error.message}` });
  }
};

export const updateTaskStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { taskId } = req.params;
  const { status } = req.body;
  try {
    const updatedTask = await prisma.task.update({
      where: {
        id: Number(taskId),
      },
      data: {
        status: status,
      },
    });
    res.json(updatedTask);
  } catch (error: any) {
    res.status(500).json({ message: `Error updating task: ${error.message}` });
  }
};

export const getUserTasks = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  try {
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { authorUserId: Number(userId) },
          { assignedUserId: Number(userId) },
        ],
      },
      include: {
        author: true,
        assignee: true,
      },
    });
    res.json(tasks);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error retrieving user's tasks: ${error.message}` });
  }
};

// ADHD-optimized task prioritization endpoint
export const getPrioritizedTasks = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const { moodScore, energyLevel, focusLevel } = req.body;

  try {
    // Get user's active tasks
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { authorUserId: Number(userId) },
          { assignedUserId: Number(userId) },
        ],
        status: {
          NOT: "Completed",
        },
      },
    });

    // Get user personalization
    const personalization = await prisma.userPersonalization.findUnique({
      where: {
        userId: Number(userId),
      },
    });

    // Get latest mood if not provided
    let currentMood = moodScore;
    let currentEnergy = energyLevel;
    let currentFocus = focusLevel;

    if (!currentMood || !currentEnergy) {
      const latestMood = await prisma.moodLog.findFirst({
        where: {
          userId: Number(userId),
        },
        orderBy: {
          timestamp: "desc",
        },
      });

      if (latestMood) {
        currentMood = currentMood || latestMood.moodScore;
        currentEnergy = currentEnergy || latestMood.energyLevel;
        currentFocus = currentFocus || latestMood.focusLevel || 5;
      } else {
        // Default values if no mood data
        currentMood = 5;
        currentEnergy = 5;
        currentFocus = 5;
      }
    }

    // Prepare user state
    const peakHours = personalization?.peakProductivityHours
      ? JSON.parse(personalization.peakProductivityHours)
      : [9, 10, 11, 14, 15];

    const userState = {
      currentMood,
      currentEnergy,
      currentFocus,
      peakProductivityHours: peakHours,
      currentHour: new Date().getHours(),
    };

    // Prioritize tasks
    const prioritizedTasks = await prioritizationEngine.prioritizeTasks(
      tasks,
      Number(userId),
      userState
    );

    // Check for overwhelm on top tasks
    const tasksWithOverwhelm = prioritizedTasks.map((task) => ({
      ...task,
      overwhelmAnalysis: prioritizationEngine.detectOverwhelm(task),
    }));

    res.json({
      tasks: tasksWithOverwhelm,
      userState,
      message: "Tasks prioritized using ADHD-optimized algorithm",
    });
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error prioritizing tasks: ${error.message}`,
      });
  }
};

// Get next best task recommendation
export const getNextBestTask = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;

  try {
    // This endpoint calls the prioritization and returns just the top task
    const tasks = await prisma.task.findMany({
      where: {
        OR: [
          { authorUserId: Number(userId) },
          { assignedUserId: Number(userId) },
        ],
        status: {
          NOT: "Completed",
        },
      },
    });

    if (tasks.length === 0) {
      res.json({
        message: "No tasks found. Time to celebrate or add new tasks!",
        task: null,
      });
      return;
    }

    // Get latest mood and personalization
    const [latestMood, personalization] = await Promise.all([
      prisma.moodLog.findFirst({
        where: { userId: Number(userId) },
        orderBy: { timestamp: "desc" },
      }),
      prisma.userPersonalization.findUnique({
        where: { userId: Number(userId) },
      }),
    ]);

    const peakHours = personalization?.peakProductivityHours
      ? JSON.parse(personalization.peakProductivityHours)
      : [9, 10, 11, 14, 15];

    const userState = {
      currentMood: latestMood?.moodScore || 5,
      currentEnergy: latestMood?.energyLevel || 5,
      currentFocus: latestMood?.focusLevel || 5,
      peakProductivityHours: peakHours,
      currentHour: new Date().getHours(),
    };

    const prioritizedTasks = await prioritizationEngine.prioritizeTasks(
      tasks,
      Number(userId),
      userState
    );

    const nextTask = prioritizedTasks[0];
    const overwhelm = prioritizationEngine.detectOverwhelm(nextTask);

    res.json({
      task: nextTask,
      overwhelmAnalysis: overwhelm,
      alternatives: prioritizedTasks.slice(1, 4), // Show 3 alternatives
      userState,
    });
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error getting next best task: ${error.message}`,
      });
  }
};
