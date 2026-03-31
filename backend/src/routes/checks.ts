import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";

export const checksRouter = Router();

checksRouter.get("/", async (req: AuthRequest, res) => {
  try {
    const checks = await prisma.check.findMany({
      where: { userId: req.userId! },
      orderBy: { orderIndex: "asc" },
    });
    res.json(checks);
  } catch (error) {
    console.error("Error fetching checks:", error);
    res.status(500).json({ error: "Failed to fetch checks" });
  }
});

checksRouter.post("/", async (req: AuthRequest, res) => {
  try {
    const { label, category, completed, orderIndex } = req.body;
    if (!label || typeof label !== "string") {
      return res.status(400).json({ error: "label is required" });
    }
    const check = await prisma.check.create({
      data: {
        label: label.trim(),
        category: category ?? "week",
        completed: completed ?? false,
        orderIndex: orderIndex ?? 0,
        userId: req.userId!,
      },
    });
    res.json(check);
  } catch (error) {
    console.error("Error creating check:", error);
    res.status(500).json({ error: "Failed to create check" });
  }
});

checksRouter.put("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.check.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const { label, category, completed, orderIndex } = req.body;
    const check = await prisma.check.update({
      where: { id },
      data: {
        ...(label !== undefined && { label: String(label).trim() }),
        ...(category !== undefined && { category }),
        ...(completed !== undefined && { completed: Boolean(completed) }),
        ...(orderIndex !== undefined && { orderIndex: Number(orderIndex) }),
      },
    });
    res.json(check);
  } catch (error) {
    console.error("Error updating check:", error);
    res.status(500).json({ error: "Failed to update check" });
  }
});

checksRouter.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.check.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    await prisma.check.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting check:", error);
    res.status(500).json({ error: "Failed to delete check" });
  }
});
