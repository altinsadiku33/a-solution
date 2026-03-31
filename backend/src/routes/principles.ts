import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";

export const principlesRouter = Router();

principlesRouter.get("/", async (req: AuthRequest, res) => {
  try {
    const principles = await prisma.principle.findMany({
      where: { userId: req.userId! },
      orderBy: { orderIndex: "asc" },
    });
    res.json(principles);
  } catch (error) {
    console.error("Error fetching principles:", error);
    res.status(500).json({ error: "Failed to fetch principles" });
  }
});

principlesRouter.post("/", async (req: AuthRequest, res) => {
  try {
    const { icon, title, description, orderIndex } = req.body;
    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "title is required" });
    }
    const principle = await prisma.principle.create({
      data: {
        icon: icon ?? "📌",
        title: title.trim(),
        description: description ?? "",
        orderIndex: orderIndex ?? 0,
        userId: req.userId!,
      },
    });
    res.json(principle);
  } catch (error) {
    console.error("Error creating principle:", error);
    res.status(500).json({ error: "Failed to create principle" });
  }
});

principlesRouter.put("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.principle.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const { icon, title, description, orderIndex } = req.body;
    const principle = await prisma.principle.update({
      where: { id },
      data: {
        ...(icon !== undefined && { icon: String(icon) }),
        ...(title !== undefined && { title: String(title).trim() }),
        ...(description !== undefined && { description: String(description) }),
        ...(orderIndex !== undefined && { orderIndex: Number(orderIndex) }),
      },
    });
    res.json(principle);
  } catch (error) {
    console.error("Error updating principle:", error);
    res.status(500).json({ error: "Failed to update principle" });
  }
});

principlesRouter.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const existing = await prisma.principle.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    await prisma.principle.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting principle:", error);
    res.status(500).json({ error: "Failed to delete principle" });
  }
});
