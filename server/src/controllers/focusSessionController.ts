import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Get focus sessions for a user
export const getFocusSessions = async (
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
      where.startTime = {};
      if (startDate) where.startTime.gte = new Date(startDate as string);
      if (endDate) where.startTime.lte = new Date(endDate as string);
    }

    const focusSessions = await prisma.focusSession.findMany({
      where,
      orderBy: {
        startTime: "desc",
      },
      take: limit ? Number(limit) : undefined,
    });

    res.json(focusSessions);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error retrieving focus sessions: ${error.message}` });
  }
};

// Start a new focus session
export const startFocusSession = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId, plannedDuration, sessionType, taskId } = req.body;

  try {
    const newSession = await prisma.focusSession.create({
      data: {
        userId,
        startTime: new Date(),
        plannedDuration,
        sessionType,
        taskId: taskId || null,
      },
    });

    res.status(201).json(newSession);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error starting focus session: ${error.message}` });
  }
};

// End a focus session
export const endFocusSession = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { sessionId } = req.params;
  const { wasInterrupted, distractions, notes, productivityRating } = req.body;

  try {
    const session = await prisma.focusSession.findUnique({
      where: {
        id: Number(sessionId),
      },
    });

    if (!session) {
      res.status(404).json({ message: "Focus session not found" });
      return;
    }

    const endTime = new Date();
    const actualDuration = Math.floor(
      (endTime.getTime() - session.startTime.getTime()) / 1000 / 60
    ); // in minutes

    const updatedSession = await prisma.focusSession.update({
      where: {
        id: Number(sessionId),
      },
      data: {
        endTime,
        actualDuration,
        wasInterrupted: wasInterrupted || false,
        distractions: distractions || 0,
        notes,
        productivityRating,
      },
    });

    res.json(updatedSession);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error ending focus session: ${error.message}` });
  }
};

// Get active focus session for a user
export const getActiveSession = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;

  try {
    const activeSession = await prisma.focusSession.findFirst({
      where: {
        userId: Number(userId),
        endTime: null,
      },
      orderBy: {
        startTime: "desc",
      },
    });

    if (!activeSession) {
      res.json({ active: false, session: null });
      return;
    }

    res.json({ active: true, session: activeSession });
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error getting active session: ${error.message}` });
  }
};

// Get focus session statistics
export const getFocusStats = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const { days = 7 } = req.query;

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const sessions = await prisma.focusSession.findMany({
      where: {
        userId: Number(userId),
        startTime: {
          gte: startDate,
        },
        endTime: {
          not: null,
        },
      },
    });

    if (sessions.length === 0) {
      res.json({
        totalSessions: 0,
        totalMinutes: 0,
        averageSessionLength: 0,
        completionRate: 0,
        interruptionRate: 0,
      });
      return;
    }

    const totalMinutes = sessions.reduce(
      (sum, session) => sum + (session.actualDuration || 0),
      0
    );
    const interrupted = sessions.filter((s) => s.wasInterrupted).length;

    const stats = {
      totalSessions: sessions.length,
      totalMinutes,
      averageSessionLength: totalMinutes / sessions.length,
      completionRate:
        ((sessions.length - interrupted) / sessions.length) * 100,
      interruptionRate: (interrupted / sessions.length) * 100,
      averageProductivity:
        sessions
          .filter((s) => s.productivityRating !== null)
          .reduce((sum, s) => sum + (s.productivityRating || 0), 0) /
        sessions.filter((s) => s.productivityRating !== null).length,
      sessions,
    };

    res.json(stats);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error calculating focus stats: ${error.message}` });
  }
};

// Update focus session
export const updateFocusSession = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { sessionId } = req.params;
  const updates = req.body;

  try {
    const updatedSession = await prisma.focusSession.update({
      where: {
        id: Number(sessionId),
      },
      data: updates,
    });

    res.json(updatedSession);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error updating focus session: ${error.message}` });
  }
};
