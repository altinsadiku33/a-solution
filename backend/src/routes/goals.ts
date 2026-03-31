import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";

export const goalsRouter = Router();

goalsRouter.get("/", async (req: AuthRequest, res) => {
  try {
    const goals = await prisma.goal.findMany({
      where: { userId: req.userId! },
      orderBy: { orderIndex: "asc" },
    });
    res.json(goals);
  } catch (error) {
    console.error("Error fetching goals:", error);
    res.status(500).json({ error: "Failed to fetch goals" });
  }
});

goalsRouter.post("/", async (req: AuthRequest, res) => {
  try {
    const { title, description, icon, tag, tagColor, target, progress, orderIndex } = req.body;
    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "title is required" });
    }
    const goal = await prisma.goal.create({
      data: {
        title: title.trim(),
        description: description ?? "",
        icon: icon ?? "🎯",
        tag: tag ?? "Priority",
        tagColor: tagColor ?? "accent",
        target: target ?? "",
        progress: Math.min(100, Math.max(0, Number(progress) || 0)),
        orderIndex: orderIndex ?? 0,
        userId: req.userId!,
      },
    });
    res.json(goal);
  } catch (error) {
    console.error("Error creating goal:", error);
    res.status(500).json({ error: "Failed to create goal" });
  }
});

goalsRouter.put("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.goal.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const { title, description, icon, tag, tagColor, target, progress, orderIndex } = req.body;
    const goal = await prisma.goal.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: String(title).trim() }),
        ...(description !== undefined && { description: String(description) }),
        ...(icon !== undefined && { icon: String(icon) }),
        ...(tag !== undefined && { tag: String(tag) }),
        ...(tagColor !== undefined && { tagColor: String(tagColor) }),
        ...(target !== undefined && { target: String(target) }),
        ...(progress !== undefined && { progress: Math.min(100, Math.max(0, Number(progress) || 0)) }),
        ...(orderIndex !== undefined && { orderIndex: Number(orderIndex) }),
      },
    });
    res.json(goal);
  } catch (error) {
    console.error("Error updating goal:", error);
    res.status(500).json({ error: "Failed to update goal" });
  }
});

goalsRouter.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.goal.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    await prisma.goal.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting goal:", error);
    res.status(500).json({ error: "Failed to delete goal" });
  }
});
