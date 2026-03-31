import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";

export const savingsRouter = Router();

savingsRouter.get("/", async (req: AuthRequest, res) => {
  try {
    let savings = await prisma.savings.findUnique({ where: { userId: req.userId! } });
    savings ??= await prisma.savings.create({
      data: { current: 0, target: 80000, userId: req.userId! },
    });
    res.json({ current: savings.current, target: savings.target });
  } catch (error) {
    console.error("Error fetching savings:", error);
    res.status(500).json({ error: "Failed to fetch savings" });
  }
});

savingsRouter.post("/", async (req: AuthRequest, res) => {
  try {
    const { current, target } = req.body;
    const currentVal = current === undefined ? undefined : Math.max(0, Number(current) || 0);
    const targetVal = target === undefined ? undefined : Math.max(0, Number(target) || 0);
    const savings = await prisma.savings.upsert({
      where: { userId: req.userId! },
      update: {
        ...(currentVal !== undefined && { current: currentVal }),
        ...(targetVal !== undefined && { target: targetVal }),
      },
      create: { current: currentVal ?? 0, target: targetVal ?? 80000, userId: req.userId! },
    });
    res.json({ current: savings.current, target: savings.target });
  } catch (error) {
    console.error("Error updating savings:", error);
    res.status(500).json({ error: "Failed to update savings" });
  }
});
