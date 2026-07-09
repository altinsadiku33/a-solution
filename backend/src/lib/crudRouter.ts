import { Response, Router } from "express";
import { z } from "zod";
import { AuthRequest } from "../middleware/auth";

// ponytail: Prisma delegate types don't unify across models, so this boundary
// is untyped on purpose — it only ever proxies Zod-validated data through.
interface CrudDelegate {
  findMany(args: unknown): Promise<unknown[]>;
  create(args: unknown): Promise<unknown>;
  findFirst(args: unknown): Promise<unknown | null>;
  update(args: unknown): Promise<unknown>;
  delete(args: unknown): Promise<unknown>;
}

export function createCrudRouter<TCreate, TUpdate>(config: {
  resourceName: string;
  delegate: CrudDelegate;
  createSchema: z.ZodType<TCreate>;
  updateSchema: z.ZodType<TUpdate>;
  orderBy: unknown;
}) {
  const router = Router();
  const { resourceName, delegate, createSchema, updateSchema, orderBy } = config;

  router.get("/", async (req: AuthRequest, res: Response) => {
    try {
      const items = await delegate.findMany({ where: { userId: req.userId! }, orderBy });
      res.json(items);
    } catch (error) {
      console.error(`Error fetching ${resourceName}:`, error);
      res.status(500).json({ error: `Failed to fetch ${resourceName}` });
    }
  });

  router.post("/", async (req: AuthRequest, res: Response) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "INVALID_DATA", details: parsed.error.issues });
    }
    try {
      const item = await delegate.create({ data: { ...parsed.data, userId: req.userId! } });
      res.json(item);
    } catch (error) {
      console.error(`Error creating ${resourceName}:`, error);
      res.status(500).json({ error: `Failed to create ${resourceName}` });
    }
  });

  router.put("/:id", async (req: AuthRequest, res: Response) => {
    const id = parseInt(req.params.id as string);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "INVALID_DATA", details: parsed.error.issues });
    }

    try {
      const existing = await delegate.findFirst({ where: { id, userId: req.userId! } });
      if (!existing) return res.status(404).json({ error: "Not found" });

      const item = await delegate.update({ where: { id }, data: parsed.data });
      res.json(item);
    } catch (error) {
      console.error(`Error updating ${resourceName}:`, error);
      res.status(500).json({ error: `Failed to update ${resourceName}` });
    }
  });

  router.delete("/:id", async (req: AuthRequest, res: Response) => {
    const id = parseInt(req.params.id as string);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    try {
      const existing = await delegate.findFirst({ where: { id, userId: req.userId! } });
      if (!existing) return res.status(404).json({ error: "Not found" });

      await delegate.delete({ where: { id } });
      res.json({ success: true });
    } catch (error) {
      console.error(`Error deleting ${resourceName}:`, error);
      res.status(500).json({ error: `Failed to delete ${resourceName}` });
    }
  });

  return router;
}

// clamp instead of reject: UI sliders already keep values in range, this is just a safety net
export const percent = () =>
  z.coerce.number().optional().transform((v) => (v === undefined ? undefined : Math.min(100, Math.max(0, v))));

export const orderIndex = () => z.coerce.number().int().optional();
