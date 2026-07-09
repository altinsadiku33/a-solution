import express from "express";
import cors from "cors";
import helmet from "helmet";
import { sectionsRouter } from "./routes/sections";
import { sectionEntriesRouter } from "./routes/sectionEntries";
import { authRouter } from "./routes/auth";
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

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Public routes
app.use("/api/auth", authRouter);

// Protected routes
app.use("/api/sections/:sectionKey/entries", requireAuth, sectionEntriesRouter);
app.use("/api/sections", requireAuth, sectionsRouter);

app.get("/api/stats", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const [goalsSection, actionsSection, savingsSection] = await Promise.all([
      prisma.sectionDef.findFirst({ where: { userId, key: "goals" } }),
      prisma.sectionDef.findFirst({ where: { userId, key: "actions" } }),
      prisma.sectionDef.findFirst({ where: { userId, key: "savings" } }),
    ]);
    const [goals, checks, savingsEntry] = await Promise.all([
      goalsSection ? prisma.entry.findMany({ where: { sectionId: goalsSection.id } }) : [],
      actionsSection ? prisma.entry.findMany({ where: { sectionId: actionsSection.id } }) : [],
      savingsSection ? prisma.entry.findFirst({ where: { sectionId: savingsSection.id } }) : null,
    ]);

    const totalGoals = goals.length;
    const avgProgress = totalGoals > 0
      ? Math.round(goals.reduce((sum, g) => sum + (Number((g.values as Record<string, unknown>).progress) || 0), 0) / totalGoals)
      : 0;
    const completedChecks = checks.filter((c) => (c.values as Record<string, unknown>).completed === true).length;
    const totalChecks = checks.length;
    const savingsValues = (savingsEntry?.values as Record<string, unknown>) ?? {};
    const savingsCurrent = Number(savingsValues.current) || 0;
    const savingsTarget = Number(savingsValues.target) || 0;
    const savingsPercent = savingsTarget > 0 ? Math.round((savingsCurrent / savingsTarget) * 100) : 0;

    res.json({
      totalGoals,
      avgProgress,
      completedChecks,
      totalChecks,
      savingsCurrent,
      savingsTarget,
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
