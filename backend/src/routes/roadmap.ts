import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";

export const roadmapRouter = Router();

roadmapRouter.get("/", async (req: AuthRequest, res) => {
  try {
    const phases = await prisma.roadmapPhase.findMany({
      where: { userId: req.userId! },
      orderBy: { orderIndex: "asc" },
      include: { items: { orderBy: { orderIndex: "asc" } } },
    });
    res.json(phases);
  } catch (error) {
    console.error("Error fetching roadmap:", error);
    res.status(500).json({ error: "Failed to fetch roadmap" });
  }
});

roadmapRouter.post("/phases", async (req: AuthRequest, res) => {
  try {
    const { title, tag, tagColor, timeRange, status, orderIndex } = req.body;
    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "title is required" });
    }
    const phase = await prisma.roadmapPhase.create({
      data: {
        title: title.trim(),
        tag: tag ?? "",
        tagColor: tagColor ?? "accent",
        timeRange: timeRange ?? "",
        status: status ?? "future",
        orderIndex: orderIndex ?? 0,
        userId: req.userId!,
      },
      include: { items: true },
    });
    res.json(phase);
  } catch (error) {
    console.error("Error creating phase:", error);
    res.status(500).json({ error: "Failed to create phase" });
  }
});

roadmapRouter.put("/phases/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.roadmapPhase.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const { title, tag, tagColor, timeRange, status, orderIndex } = req.body;
    const phase = await prisma.roadmapPhase.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: String(title).trim() }),
        ...(tag !== undefined && { tag: String(tag) }),
        ...(tagColor !== undefined && { tagColor: String(tagColor) }),
        ...(timeRange !== undefined && { timeRange: String(timeRange) }),
        ...(status !== undefined && { status: String(status) }),
        ...(orderIndex !== undefined && { orderIndex: Number(orderIndex) }),
      },
      include: { items: true },
    });
    res.json(phase);
  } catch (error) {
    console.error("Error updating phase:", error);
    res.status(500).json({ error: "Failed to update phase" });
  }
});

roadmapRouter.delete("/phases/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.roadmapPhase.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    await prisma.roadmapPhase.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting phase:", error);
    res.status(500).json({ error: "Failed to delete phase" });
  }
});

roadmapRouter.post("/items", async (req: AuthRequest, res) => {
  try {
    const { icon, title, description, tag, phaseId, orderIndex } = req.body;
    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "title is required" });
    }
    if (!phaseId || typeof phaseId !== "number") {
      return res.status(400).json({ error: "phaseId is required" });
    }

    const phase = await prisma.roadmapPhase.findFirst({ where: { id: phaseId, userId: req.userId! } });
    if (!phase) return res.status(404).json({ error: "Phase not found" });

    const item = await prisma.roadmapItem.create({
      data: {
        icon: icon ?? "📌",
        title: title.trim(),
        description: description ?? "",
        tag: tag ?? "",
        phaseId,
        orderIndex: orderIndex ?? 0,
      },
    });
    res.json(item);
  } catch (error) {
    console.error("Error creating roadmap item:", error);
    res.status(500).json({ error: "Failed to create roadmap item" });
  }
});

roadmapRouter.put("/items/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const item = await prisma.roadmapItem.findUnique({ where: { id }, include: { phase: true } });
    if (!item || item.phase.userId !== req.userId!) return res.status(404).json({ error: "Not found" });

    const { icon, title, description, tag, orderIndex } = req.body;
    const updated = await prisma.roadmapItem.update({
      where: { id },
      data: {
        ...(icon !== undefined && { icon: String(icon) }),
        ...(title !== undefined && { title: String(title).trim() }),
        ...(description !== undefined && { description: String(description) }),
        ...(tag !== undefined && { tag: String(tag) }),
        ...(orderIndex !== undefined && { orderIndex: Number(orderIndex) }),
      },
    });
    res.json(updated);
  } catch (error) {
    console.error("Error updating roadmap item:", error);
    res.status(500).json({ error: "Failed to update roadmap item" });
  }
});

roadmapRouter.delete("/items/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const item = await prisma.roadmapItem.findUnique({ where: { id }, include: { phase: true } });
    if (!item || item.phase.userId !== req.userId!) return res.status(404).json({ error: "Not found" });

    await prisma.roadmapItem.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting roadmap item:", error);
    res.status(500).json({ error: "Failed to delete roadmap item" });
  }
});
