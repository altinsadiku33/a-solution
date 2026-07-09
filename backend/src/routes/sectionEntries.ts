import { Router, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";
import { buildEntryValuesSchema, validateRelations } from "../lib/dynamicSchema";
import { computeFormulaValues } from "../lib/formula";

export const sectionEntriesRouter = Router({ mergeParams: true });

interface SectionRequest extends AuthRequest {
  section?: { id: number; fields: { key: string; type: string; config: unknown }[] };
}

// formula fields are never stored (see Entry.values comment in schema.prisma) -
// every response recomputes them fresh from the entry's other field values.
function withComputedFormulas<T extends { values: unknown }>(entry: T, fields: { key: string; type: string; config: unknown }[]): T {
  const values = entry.values as Record<string, unknown>;
  return { ...entry, values: { ...values, ...computeFormulaValues(fields, values) } };
}

async function loadSection(req: SectionRequest, res: Response, next: NextFunction) {
  const section = await prisma.sectionDef.findFirst({
    where: { key: req.params.sectionKey as string, userId: req.userId! },
    include: { fields: true },
  });
  if (!section) return res.status(404).json({ error: "Section not found" });
  req.section = section;
  next();
}

sectionEntriesRouter.use(loadSection);

sectionEntriesRouter.get("/", async (req: SectionRequest, res) => {
  try {
    const entries = await prisma.entry.findMany({
      where: { sectionId: req.section!.id, userId: req.userId! },
      orderBy: { orderIndex: "asc" },
    });
    res.json(entries.map((e) => withComputedFormulas(e, req.section!.fields)));
  } catch (error) {
    console.error("Error fetching entries:", error);
    res.status(500).json({ error: "Failed to fetch entries" });
  }
});

sectionEntriesRouter.post("/", async (req: SectionRequest, res) => {
  const schema = buildEntryValuesSchema(req.section!.fields);
  const parsed = schema.safeParse(req.body.values ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: "INVALID_DATA", details: parsed.error.issues });
  }
  const relationError = await validateRelations(prisma, req.section!.fields, parsed.data, req.userId!);
  if (relationError) return res.status(400).json({ error: relationError });
  try {
    const entry = await prisma.entry.create({
      data: {
        sectionId: req.section!.id,
        userId: req.userId!,
        values: parsed.data as Prisma.InputJsonValue,
        orderIndex: typeof req.body.orderIndex === "number" ? req.body.orderIndex : 0,
      },
    });
    res.json(withComputedFormulas(entry, req.section!.fields));
  } catch (error) {
    console.error("Error creating entry:", error);
    res.status(500).json({ error: "Failed to create entry" });
  }
});

sectionEntriesRouter.put("/:id", async (req: SectionRequest, res) => {
  const id = parseInt(req.params.id as string);
  if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const schema = buildEntryValuesSchema(req.section!.fields);
  const parsed = schema.safeParse(req.body.values ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: "INVALID_DATA", details: parsed.error.issues });
  }
  const relationError = await validateRelations(prisma, req.section!.fields, parsed.data, req.userId!);
  if (relationError) return res.status(400).json({ error: relationError });

  try {
    const existing = await prisma.entry.findFirst({ where: { id, sectionId: req.section!.id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const mergedValues = { ...(existing.values as object), ...parsed.data };
    const entry = await prisma.entry.update({
      where: { id },
      data: {
        values: mergedValues as Prisma.InputJsonValue,
        ...(typeof req.body.orderIndex === "number" && { orderIndex: req.body.orderIndex }),
      },
    });
    res.json(withComputedFormulas(entry, req.section!.fields));
  } catch (error) {
    console.error("Error updating entry:", error);
    res.status(500).json({ error: "Failed to update entry" });
  }
});

sectionEntriesRouter.delete("/:id", async (req: SectionRequest, res) => {
  const id = parseInt(req.params.id as string);
  if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  try {
    const existing = await prisma.entry.findFirst({ where: { id, sectionId: req.section!.id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    await prisma.entry.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting entry:", error);
    res.status(500).json({ error: "Failed to delete entry" });
  }
});
