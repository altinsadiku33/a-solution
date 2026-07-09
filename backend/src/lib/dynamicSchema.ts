import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { percent } from "./crudRouter";

export const FIELD_TYPES = [
  "text",
  "number",
  "currency",
  "percent",
  "date",
  "boolean",
  "select",
  "relation",
  "formula",
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export interface FieldDefLike {
  key: string;
  type: string;
  config: unknown;
}

interface SelectConfig {
  options?: { value: string }[];
}

interface RelationConfig {
  targetSectionKey?: string;
  cardinality?: "one" | "many";
}

function schemaForField(field: FieldDefLike): z.ZodType {
  switch (field.type as FieldType) {
    case "text":
      return z.string().optional();
    case "number":
    case "currency":
      return z.coerce.number().optional();
    case "percent":
      return percent();
    case "date":
      return z.string().optional(); // ISO date string, e.g. "2026-03-01"
    case "boolean":
      return z.boolean().optional();
    case "select": {
      const cfg = (field.config ?? {}) as SelectConfig;
      const values = (cfg.options ?? []).map((o) => o.value);
      return values.length > 0 ? z.enum(values as [string, ...string[]]).optional() : z.string().optional();
    }
    case "relation": {
      const cfg = (field.config ?? {}) as RelationConfig;
      return cfg.cardinality === "many"
        ? z.array(z.coerce.number()).optional()
        : z.coerce.number().optional();
    }
    default:
      return z.string().optional();
  }
}

// formula fields are computed, never accepted as input or stored
export function buildEntryValuesSchema(fields: FieldDefLike[]) {
  const shape: Record<string, z.ZodType> = {};
  for (const field of fields) {
    if (field.type === "formula") continue;
    shape[field.key] = schemaForField(field);
  }
  return z.object(shape).partial();
}

// relation values point at Entry ids in another section - Zod can check shape
// (number vs number[]) but not that the id actually exists and belongs to this
// user, so that's a separate async pass after schema validation.
export async function validateRelations(
  prisma: PrismaClient,
  fields: FieldDefLike[],
  values: Record<string, unknown>,
  userId: number
): Promise<string | null> {
  for (const field of fields) {
    if (field.type !== "relation" || !(field.key in values)) continue;
    const cfg = (field.config ?? {}) as RelationConfig;
    if (!cfg.targetSectionKey) continue;

    const targetSection = await prisma.sectionDef.findFirst({
      where: { key: cfg.targetSectionKey, userId },
    });
    if (!targetSection) return `"${field.key}" points at a section that no longer exists`;

    const raw = values[field.key];
    const ids = Array.isArray(raw) ? raw : raw === undefined || raw === null ? [] : [raw];
    if (ids.length === 0) continue;

    const count = await prisma.entry.count({
      where: { id: { in: ids as number[] }, sectionId: targetSection.id, userId },
    });
    if (count !== ids.length) return `"${field.key}" references an entry that doesn't exist`;
  }
  return null;
}
