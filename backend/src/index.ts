import express from "express";
import cors from "cors";
import helmet from "helmet";
import { authRouter } from "./routes/auth";
import { checksRouter } from "./routes/checks";
import { goalsRouter } from "./routes/goals";
import { savingsRouter } from "./routes/savings";
import { roadmapRouter } from "./routes/roadmap";
import { scheduleRouter } from "./routes/schedule";
import { principlesRouter } from "./routes/principles";
import { prisma } from "./lib/prisma";
import { AuthRequest, requireAuth } from "./middleware/auth";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  })
);
app.use(express.json({ limit: "1mb" }));

// Public routes
app.use("/api/auth", authRouter);
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Protected routes
app.use("/api/checks", requireAuth, checksRouter);
app.use("/api/goals", requireAuth, goalsRouter);
app.use("/api/savings", requireAuth, savingsRouter);
app.use("/api/roadmap", requireAuth, roadmapRouter);
app.use("/api/schedule", requireAuth, scheduleRouter);
app.use("/api/principles", requireAuth, principlesRouter);

app.get("/api/stats", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const goals = await prisma.goal.findMany({ where: { userId } });
    const checks = await prisma.check.findMany({ where: { userId } });
    let savings = await prisma.savings.findUnique({ where: { userId } });
    savings ??= await prisma.savings.create({ data: { current: 0, target: 80000, userId } });

    const totalGoals = goals.length;
    const avgProgress = totalGoals > 0 ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / totalGoals) : 0;
    const completedChecks = checks.filter((c) => c.completed).length;
    const totalChecks = checks.length;
    const savingsPercent = savings.target > 0 ? Math.round((savings.current / savings.target) * 100) : 0;

    res.json({
      totalGoals,
      avgProgress,
      completedChecks,
      totalChecks,
      savingsCurrent: savings.current,
      savingsTarget: savings.target,
      savingsPercent,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

app.listen(PORT, () => {
  console.log(`A Solution API running on port ${PORT}`);
});
