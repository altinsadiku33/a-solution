import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";

export const scheduleRouter = Router();

scheduleRouter.get("/", async (req: AuthRequest, res) => {
  try {
    const blocks = await prisma.scheduleBlock.findMany({
      where: { userId: req.userId! },
      orderBy: [{ day: "asc" }, { orderIndex: "asc" }],
    });
    res.json(blocks);
  } catch (error) {
    console.error("Error fetching schedule:", error);
    res.status(500).json({ error: "Failed to fetch schedule" });
  }
});

scheduleRouter.post("/", async (req: AuthRequest, res) => {
  try {
    const { day, label, colorKey, orderIndex } = req.body;
    if (!day || typeof day !== "string" || !label || typeof label !== "string") {
      return res.status(400).json({ error: "day and label are required" });
    }
    const block = await prisma.scheduleBlock.create({
      data: {
        day: day.trim(),
        label: label.trim(),
        colorKey: colorKey ?? "accent",
        orderIndex: orderIndex ?? 0,
        userId: req.userId!,
      },
    });
    res.json(block);
  } catch (error) {
    console.error("Error creating schedule block:", error);
    res.status(500).json({ error: "Failed to create schedule block" });
  }
});

scheduleRouter.put("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.scheduleBlock.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const { day, label, colorKey, orderIndex } = req.body;
    const block = await prisma.scheduleBlock.update({
      where: { id },
      data: {
        ...(day !== undefined && { day: String(day).trim() }),
        ...(label !== undefined && { label: String(label).trim() }),
        ...(colorKey !== undefined && { colorKey: String(colorKey) }),
        ...(orderIndex !== undefined && { orderIndex: Number(orderIndex) }),
      },
    });
    res.json(block);
  } catch (error) {
    console.error("Error updating schedule block:", error);
    res.status(500).json({ error: "Failed to update schedule block" });
  }
});

scheduleRouter.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.scheduleBlock.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    await prisma.scheduleBlock.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting schedule block:", error);
    res.status(500).json({ error: "Failed to delete schedule block" });
  }
});
