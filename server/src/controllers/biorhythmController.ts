import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Log biorhythm data
export const logBiorhythmData = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId, hourOfDay, energyLevel, focusLevel, tasksCompleted, activityType } = req.body;

  try {
    const biorhythmData = await prisma.biorhythmData.create({
      data: {
        userId,
        hourOfDay,
        energyLevel,
        focusLevel,
        tasksCompleted: tasksCompleted || 0,
        activityType,
      },
    });

    res.status(201).json(biorhythmData);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error logging biorhythm data: ${error.message}` });
  }
};

// Get biorhythm patterns for a user
export const getBiorhythmPatterns = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const { days = 30 } = req.query;

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const biorhythmData = await prisma.biorhythmData.findMany({
      where: {
        userId: Number(userId),
        date: {
          gte: startDate,
        },
      },
      orderBy: {
        date: "desc",
      },
    });

    if (biorhythmData.length === 0) {
      res.json({
        message: "Not enough data to determine patterns",
        patterns: null,
      });
      return;
    }

    // Group by hour of day to find peak productivity hours
    const hourlyData: { [hour: number]: { energy: number[]; focus: number[]; tasks: number } } = {};

    biorhythmData.forEach((data) => {
      if (!hourlyData[data.hourOfDay]) {
        hourlyData[data.hourOfDay] = { energy: [], focus: [], tasks: 0 };
      }
      hourlyData[data.hourOfDay].energy.push(data.energyLevel);
      if (data.focusLevel) {
        hourlyData[data.hourOfDay].focus.push(data.focusLevel);
      }
      hourlyData[data.hourOfDay].tasks += data.tasksCompleted;
    });

    // Calculate averages for each hour
    const hourlyAverages = Object.keys(hourlyData).map((hour) => {
      const hourNum = parseInt(hour);
      const data = hourlyData[hourNum];
      return {
        hour: hourNum,
        avgEnergy: data.energy.reduce((a, b) => a + b, 0) / data.energy.length,
        avgFocus:
          data.focus.length > 0
            ? data.focus.reduce((a, b) => a + b, 0) / data.focus.length
            : 0,
        totalTasks: data.tasks,
        dataPoints: data.energy.length,
      };
    });

    // Sort by average energy to find peak hours
    const sortedByEnergy = [...hourlyAverages].sort(
      (a, b) => b.avgEnergy - a.avgEnergy
    );

    const peakHours = sortedByEnergy.slice(0, 3).map((h) => h.hour);
    const lowEnergyHours = sortedByEnergy.slice(-3).map((h) => h.hour);

    // Determine if user is a morning person or night owl
    const morningEnergy = hourlyAverages
      .filter((h) => h.hour >= 6 && h.hour <= 11)
      .reduce((sum, h) => sum + h.avgEnergy, 0) /
      hourlyAverages.filter((h) => h.hour >= 6 && h.hour <= 11).length || 0;

    const eveningEnergy = hourlyAverages
      .filter((h) => h.hour >= 18 && h.hour <= 23)
      .reduce((sum, h) => sum + h.avgEnergy, 0) /
      hourlyAverages.filter((h) => h.hour >= 18 && h.hour <= 23).length || 0;

    const isMorningPerson = morningEnergy > eveningEnergy;
    const isNightOwl = eveningEnergy > morningEnergy && eveningEnergy > 6;

    const patterns = {
      peakProductivityHours: peakHours,
      lowEnergyHours,
      isMorningPerson,
      isNightOwl,
      hourlyBreakdown: hourlyAverages,
      averageEnergyLevel:
        biorhythmData.reduce((sum, d) => sum + d.energyLevel, 0) /
        biorhythmData.length,
      totalDataPoints: biorhythmData.length,
      dateRange: {
        start: startDate,
        end: new Date(),
      },
    };

    res.json(patterns);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error analyzing biorhythm patterns: ${error.message}` });
  }
};

// Get task recommendations based on current time and biorhythm
export const getTimeBasedRecommendations = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;

  try {
    const currentHour = new Date().getHours();

    // Get user's biorhythm patterns
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    const biorhythmData = await prisma.biorhythmData.findMany({
      where: {
        userId: Number(userId),
        date: {
          gte: startDate,
        },
        hourOfDay: currentHour,
      },
    });

    if (biorhythmData.length === 0) {
      res.json({
        currentHour,
        recommendation: "Not enough historical data for this time",
        suggestedTaskTypes: ["any"],
      });
      return;
    }

    const avgEnergy =
      biorhythmData.reduce((sum, d) => sum + d.energyLevel, 0) /
      biorhythmData.length;
    const avgFocus =
      biorhythmData
        .filter((d) => d.focusLevel !== null)
        .reduce((sum, d) => sum + (d.focusLevel || 0), 0) /
      biorhythmData.filter((d) => d.focusLevel !== null).length || 0;

    let recommendation = "";
    let suggestedTaskTypes: string[] = [];
    let energyLevel = "";

    if (avgEnergy >= 7) {
      energyLevel = "high";
      recommendation =
        "Your energy is typically high at this time. Great for tackling challenging tasks!";
      suggestedTaskTypes = [
        "High focus tasks",
        "Complex problem-solving",
        "Creative work",
        "Important meetings",
      ];
    } else if (avgEnergy >= 4) {
      energyLevel = "medium";
      recommendation =
        "Moderate energy levels. Good for steady, routine work.";
      suggestedTaskTypes = [
        "Routine tasks",
        "Email and communication",
        "Planning and organizing",
        "Medium complexity tasks",
      ];
    } else {
      energyLevel = "low";
      recommendation =
        "Energy tends to be lower now. Consider lighter tasks or a break.";
      suggestedTaskTypes = [
        "Simple administrative tasks",
        "Organizing",
        "Light reading",
        "Take a break",
      ];
    }

    // Get actual tasks from database that match the recommendation
    const tasks = await prisma.task.findMany({
      where: {
        assignedUserId: Number(userId),
        status: {
          not: "Completed",
        },
      },
    });

    // Filter tasks based on energy and focus requirements
    const recommendedTasks = tasks.filter((task) => {
      if (energyLevel === "high") {
        return task.energyRequired === "high" || task.focusRequired === "high";
      } else if (energyLevel === "medium") {
        return task.energyRequired === "medium" || task.energyRequired === "low";
      } else {
        return task.energyRequired === "low" && task.focusRequired === "low";
      }
    });

    res.json({
      currentHour,
      energyLevel,
      averageEnergy: avgEnergy,
      averageFocus: avgFocus,
      recommendation,
      suggestedTaskTypes,
      recommendedTasks: recommendedTasks.slice(0, 5), // Top 5 tasks
      basedOnDataPoints: biorhythmData.length,
    });
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error getting time-based recommendations: ${error.message}`,
      });
  }
};

// Update user personalization based on biorhythm patterns
export const updatePersonalizationFromBiorhythm = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;

  try {
    // Get biorhythm patterns
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    const biorhythmData = await prisma.biorhythmData.findMany({
      where: {
        userId: Number(userId),
        date: {
          gte: startDate,
        },
      },
    });

    if (biorhythmData.length < 10) {
      res.json({
        message: "Not enough data to update personalization",
        updated: false,
      });
      return;
    }

    // Calculate patterns
    const hourlyData: { [hour: number]: number[] } = {};
    biorhythmData.forEach((data) => {
      if (!hourlyData[data.hourOfDay]) {
        hourlyData[data.hourOfDay] = [];
      }
      hourlyData[data.hourOfDay].push(data.energyLevel);
    });

    const hourlyAverages = Object.keys(hourlyData).map((hour) => {
      const hourNum = parseInt(hour);
      return {
        hour: hourNum,
        avgEnergy:
          hourlyData[hourNum].reduce((a, b) => a + b, 0) /
          hourlyData[hourNum].length,
      };
    });

    const sortedByEnergy = [...hourlyAverages].sort(
      (a, b) => b.avgEnergy - a.avgEnergy
    );
    const peakHours = sortedByEnergy.slice(0, 5).map((h) => h.hour);

    const morningEnergy = hourlyAverages
      .filter((h) => h.hour >= 6 && h.hour <= 11)
      .reduce((sum, h) => sum + h.avgEnergy, 0) /
      hourlyAverages.filter((h) => h.hour >= 6 && h.hour <= 11).length || 0;

    const eveningEnergy = hourlyAverages
      .filter((h) => h.hour >= 18 && h.hour <= 23)
      .reduce((sum, h) => sum + h.avgEnergy, 0) /
      hourlyAverages.filter((h) => h.hour >= 18 && h.hour <= 23).length || 0;

    const isMorningPerson = morningEnergy > eveningEnergy;
    const isNightOwl = eveningEnergy > morningEnergy && eveningEnergy > 6;

    // Update personalization
    const personalization = await prisma.userPersonalization.upsert({
      where: {
        userId: Number(userId),
      },
      update: {
        peakProductivityHours: JSON.stringify(peakHours),
        isMorningPerson,
        isNightOwl,
      },
      create: {
        userId: Number(userId),
        peakProductivityHours: JSON.stringify(peakHours),
        isMorningPerson,
        isNightOwl,
      },
    });

    res.json({
      message: "Personalization updated based on biorhythm patterns",
      updated: true,
      personalization,
    });
  } catch (error: any) {
    res
      .status(500)
      .json({
        message: `Error updating personalization: ${error.message}`,
      });
  }
};

// Get biorhythm data for a specific date range
export const getBiorhythmData = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { userId } = req.params;
  const { startDate, endDate } = req.query;

  try {
    const where: any = {
      userId: Number(userId),
    };

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const biorhythmData = await prisma.biorhythmData.findMany({
      where,
      orderBy: {
        date: "desc",
      },
    });

    res.json(biorhythmData);
  } catch (error: any) {
    res
      .status(500)
      .json({ message: `Error retrieving biorhythm data: ${error.message}` });
  }
};
