import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";
import { FIELD_TYPES } from "../lib/dynamicSchema";
import { parseFormula } from "../lib/formula";

export const sectionsRouter = Router();

// The 6 hand-built pages get a SectionDef row too, so their nav label/icon/
// order/visibility is settings-driven like any custom section. `route` set
// marks them as built-in: Settings won't offer a field editor or delete for
// these, and Nav links straight to `route` instead of `/s/{key}`.
const BUILTIN_SECTIONS = [
  { key: "home", name: "Home", route: "/", orderIndex: 0 },
  { key: "roadmap", name: "Roadmap", route: "/roadmap", orderIndex: 1 },
  { key: "income", name: "Income", route: "/income", orderIndex: 2 },
  { key: "goals", name: "Goals", route: "/goals", orderIndex: 3 },
  { key: "rhythm", name: "Rhythm", route: "/rhythm", orderIndex: 4 },
  { key: "savings", name: "Savings", route: "/savings", orderIndex: 5 },
  { key: "actions", name: "Actions", route: "/actions", orderIndex: 6 },
];

async function ensureBuiltinSections(userId: number) {
  // Matched by key, not `route`: a migrated built-in gets repointed to
  // route=null on purpose (see scripts/migrate-to-generic.ts) and must still
  // count as "already exists" so this doesn't try to recreate it.
  const existing = await prisma.sectionDef.findMany({
    where: { userId, key: { in: BUILTIN_SECTIONS.map((b) => b.key) } },
    select: { key: true },
  });
  const existingKeys = new Set(existing.map((s) => s.key));
  const missing = BUILTIN_SECTIONS.filter((b) => !existingKeys.has(b.key));
  if (missing.length > 0) {
    await prisma.sectionDef.createMany({ data: missing.map((b) => ({ ...b, userId })) });
  }
}

const fieldSchema = z.object({
  key: z.string().trim().min(1),
  label: z.string().trim().min(1),
  type: z.enum(FIELD_TYPES),
  config: z.unknown().optional().default({}),
  orderIndex: z.coerce.number().int().optional().default(0),
});

const createSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "key must be lowercase letters, numbers, and hyphens"),
  name: z.string().trim().min(1),
  icon: z.string().optional(),
  viewType: z.enum(["list", "grid_by_day", "timeline", "calculator"]).optional(),
  viewConfig: z.unknown().optional(),
  orderIndex: z.coerce.number().int().optional(),
  fields: z.array(fieldSchema).default([]),
});

function validateFieldFormulas(fields: z.infer<typeof fieldSchema>[]): string | null {
  for (const f of fields) {
    if (f.type !== "formula") continue;
    const expression = (f.config as { expression?: string } | undefined)?.expression;
    if (!expression) return `"${f.label}" needs a formula expression`;
    try {
      parseFormula(expression);
    } catch (e) {
      return `"${f.label}" has an invalid formula: ${(e as Error).message}`;
    }
  }
  return null;
}

const updateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  icon: z.string().optional(),
  viewType: z.enum(["list", "grid_by_day", "timeline", "calculator"]).optional(),
  viewConfig: z.unknown().optional(),
  orderIndex: z.coerce.number().int().optional(),
  visible: z.boolean().optional(),
  fields: z.array(fieldSchema).optional(), // when present, fully replaces the field set
});

sectionsRouter.get("/", async (req: AuthRequest, res) => {
  try {
    await ensureBuiltinSections(req.userId!);
    const sections = await prisma.sectionDef.findMany({
      where: { userId: req.userId! },
      orderBy: { orderIndex: "asc" },
      include: { fields: { orderBy: { orderIndex: "asc" } } },
    });
    res.json(sections);
  } catch (error) {
    console.error("Error fetching sections:", error);
    res.status(500).json({ error: "Failed to fetch sections" });
  }
});

sectionsRouter.post("/", async (req: AuthRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "INVALID_DATA", details: parsed.error.issues });
  }
  const formulaError = validateFieldFormulas(parsed.data.fields);
  if (formulaError) return res.status(400).json({ error: formulaError });
  try {
    const { fields, ...sectionData } = parsed.data;
    const section = await prisma.sectionDef.create({
      data: {
        ...sectionData,
        viewConfig: sectionData.viewConfig as Prisma.InputJsonValue,
        userId: req.userId!,
        fields: { create: fields.map((f) => ({ ...f, config: f.config as object })) },
      },
      include: { fields: { orderBy: { orderIndex: "asc" } } },
    });
    res.json(section);
  } catch (error: unknown) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return res.status(409).json({ error: "A section with that key already exists" });
    }
    console.error("Error creating section:", error);
    res.status(500).json({ error: "Failed to create section" });
  }
});

sectionsRouter.put("/:id", async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id as string);
  if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "INVALID_DATA", details: parsed.error.issues });
  }
  if (parsed.data.fields) {
    const formulaError = validateFieldFormulas(parsed.data.fields);
    if (formulaError) return res.status(400).json({ error: formulaError });
  }

  try {
    const existing = await prisma.sectionDef.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const { fields, ...sectionData } = parsed.data;

    const section = await prisma.$transaction(async (tx) => {
      if (fields) {
        await tx.fieldDef.deleteMany({ where: { sectionId: id } });
        await tx.fieldDef.createMany({
          data: fields.map((f) => ({ ...f, config: f.config as object, sectionId: id })),
        });
      }
      return tx.sectionDef.update({
        where: { id },
        data: { ...sectionData, viewConfig: sectionData.viewConfig as Prisma.InputJsonValue },
        include: { fields: { orderBy: { orderIndex: "asc" } } },
      });
    });

    res.json(section);
  } catch (error) {
    console.error("Error updating section:", error);
    res.status(500).json({ error: "Failed to update section" });
  }
});

sectionsRouter.delete("/:id", async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id as string);
  if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  try {
    const existing = await prisma.sectionDef.findFirst({ where: { id, userId: req.userId! } });
    if (!existing) return res.status(404).json({ error: "Not found" });
    if (existing.route) {
      return res.status(400).json({ error: "Cannot delete a built-in section — hide it instead" });
    }

    await prisma.sectionDef.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting section:", error);
    res.status(500).json({ error: "Failed to delete section" });
  }
});
