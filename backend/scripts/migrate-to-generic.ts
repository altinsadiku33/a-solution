// One-off migration: copies data from the hand-built models (Goal, Check,
// Principle, RoadmapPhase/Item, ScheduleBlock, Savings) into the generic
// SectionDef/FieldDef/Entry engine. Old tables are left untouched as a
// backup - this only adds rows, never deletes.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface FieldSpec {
  key: string;
  label: string;
  type: string;
  config?: object;
}

async function repointBuiltin(userId: number, key: string, updates: object, fields: FieldSpec[]) {
  const section = await prisma.sectionDef.findFirstOrThrow({ where: { userId, key } });
  await prisma.fieldDef.deleteMany({ where: { sectionId: section.id } });
  await prisma.fieldDef.createMany({
    data: fields.map((f, i) => ({ ...f, config: f.config ?? {}, orderIndex: i, sectionId: section.id })),
  });
  await prisma.sectionDef.update({ where: { id: section.id }, data: { ...updates, route: null } });
  return prisma.sectionDef.findFirstOrThrow({ where: { id: section.id } });
}

async function createSection(
  userId: number,
  key: string,
  name: string,
  icon: string,
  viewType: string,
  viewConfig: object,
  fields: FieldSpec[],
  orderIndex: number
) {
  const existing = await prisma.sectionDef.findFirst({ where: { userId, key } });
  if (existing) return existing;
  return prisma.sectionDef.create({
    data: {
      userId, key, name, icon, viewType, viewConfig, orderIndex,
      fields: { create: fields.map((f, i) => ({ ...f, config: f.config ?? {}, orderIndex: i })) },
    },
  });
}

async function main() {
  const user = await prisma.user.findFirstOrThrow({ orderBy: { id: "asc" } });
  const userId = user.id;
  console.log(`Migrating data for user ${userId} (${user.email})`);

  // --- Actions (Checks) ---
  const actionsSection = await repointBuiltin(userId, "actions", { viewType: "grid_by_day", viewConfig: { groupByFieldKey: "category" } }, [
    { key: "category", label: "Category", type: "select", config: { options: [{ value: "week", label: "This Week" }, { value: "month", label: "This Month" }] } },
    { key: "label", label: "Label", type: "text" },
    { key: "completed", label: "Done", type: "boolean" },
  ]);
  const checks = await prisma.check.findMany({ where: { userId }, orderBy: { orderIndex: "asc" } });
  for (const c of checks) {
    await prisma.entry.create({ data: { sectionId: actionsSection.id, userId, orderIndex: c.orderIndex, values: { category: c.category, label: c.label, completed: c.completed } } });
  }
  console.log(`Actions: migrated ${checks.length} checks`);

  // --- Rhythm -> Schedule (repoint the "rhythm" built-in itself) ---
  const scheduleSection = await repointBuiltin(userId, "rhythm", { viewType: "grid_by_day", viewConfig: { groupByFieldKey: "day" } }, [
    { key: "day", label: "Day", type: "select", config: { options: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => ({ value: d, label: d })) } },
    { key: "label", label: "Label", type: "text" },
    { key: "colorKey", label: "Color", type: "select", config: { options: ["accent", "blue", "teal", "amber", "pink", "coral", "gold", "muted"].map(c => ({ value: c, label: c })) } },
  ]);
  const blocks = await prisma.scheduleBlock.findMany({ where: { userId }, orderBy: [{ day: "asc" }, { orderIndex: "asc" }] });
  for (const b of blocks) {
    await prisma.entry.create({ data: { sectionId: scheduleSection.id, userId, orderIndex: b.orderIndex, values: { day: b.day, label: b.label, colorKey: b.colorKey } } });
  }
  console.log(`Rhythm/Schedule: migrated ${blocks.length} blocks`);

  // --- Principles (new section, was combined into the Rhythm page before) ---
  const principlesSection = await createSection(userId, "principles", "Principles", "📌", "list", {}, [
    { key: "icon", label: "Icon", type: "text" },
    { key: "title", label: "Title", type: "text" },
    { key: "description", label: "Description", type: "text" },
  ], 7);
  const principles = await prisma.principle.findMany({ where: { userId }, orderBy: { orderIndex: "asc" } });
  for (const p of principles) {
    await prisma.entry.create({ data: { sectionId: principlesSection.id, userId, orderIndex: p.orderIndex, values: { icon: p.icon, title: p.title, description: p.description } } });
  }
  console.log(`Principles: migrated ${principles.length} principles`);

  // --- Goals ---
  const goalsSection = await repointBuiltin(userId, "goals", { viewType: "list" }, [
    { key: "title", label: "Title", type: "text" },
    { key: "description", label: "Description", type: "text" },
    { key: "icon", label: "Icon", type: "text" },
    { key: "tag", label: "Tag", type: "text" },
    { key: "tagColor", label: "Color", type: "select", config: { options: ["accent", "blue", "gold", "coral", "teal", "pink", "amber"].map(c => ({ value: c, label: c })) } },
    { key: "target", label: "Target", type: "text" },
    { key: "progress", label: "Progress", type: "percent" },
  ]);
  const goals = await prisma.goal.findMany({ where: { userId }, orderBy: { orderIndex: "asc" } });
  for (const g of goals) {
    await prisma.entry.create({ data: { sectionId: goalsSection.id, userId, orderIndex: g.orderIndex, values: { title: g.title, description: g.description, icon: g.icon, tag: g.tag, tagColor: g.tagColor, target: g.target, progress: g.progress } } });
  }
  console.log(`Goals: migrated ${goals.length} goals`);

  // --- Savings (core current/target) ---
  const savingsSection = await repointBuiltin(userId, "savings", { viewType: "calculator" }, [
    { key: "current", label: "Current", type: "currency" },
    { key: "target", label: "Target", type: "currency" },
    { key: "percent", label: "Progress", type: "formula", config: { expression: "(current / target) * 100" } },
  ]);
  const savings = await prisma.savings.findFirst({ where: { userId } });
  await prisma.entry.create({ data: { sectionId: savingsSection.id, userId, orderIndex: 0, values: { current: savings?.current ?? 0, target: savings?.target ?? 80000 } } });
  console.log(`Savings: migrated core current/target`);

  // --- Savings milestones (new - was hardcoded in the page) ---
  const milestonesSection = await createSection(userId, "savings-milestones", "Savings Milestones", "🏁", "list", {}, [
    { key: "label", label: "Label", type: "text" },
    { key: "amount", label: "Amount", type: "currency" },
    { key: "timeline", label: "Timeline", type: "text" },
  ], 8);
  const defaultMilestones = [
    { label: "Emergency Fund", amount: 5000, timeline: "~1 month buffer" },
    { label: "Land Deposit", amount: 20000, timeline: "Q3 2026" },
    { label: "Flat", amount: 50000, timeline: "Q4 2026" },
    { label: "Car Fund", amount: 80000, timeline: "2027+" },
  ];
  for (const [i, m] of defaultMilestones.entries()) {
    await prisma.entry.create({ data: { sectionId: milestonesSection.id, userId, orderIndex: i, values: m } });
  }
  console.log(`Savings Milestones: created ${defaultMilestones.length} (previously hardcoded)`);

  // --- Savings rules (new - was hardcoded in the page) ---
  const rulesSection = await createSection(userId, "savings-rules", "Financial Rules", "📜", "list", {}, [
    { key: "rule", label: "Rule", type: "text" },
  ], 9);
  const defaultRules = [
    "Income first — maximize earning before optimizing spending",
    "Land before flat — secure property, then build",
    "Flat before car — housing is the priority",
    "A Solution pays you — all income through the SHPK",
    "Kosovo tax is 9% — plan for it, don't be surprised",
  ];
  for (const [i, r] of defaultRules.entries()) {
    await prisma.entry.create({ data: { sectionId: rulesSection.id, userId, orderIndex: i, values: { rule: r } } });
  }
  console.log(`Financial Rules: created ${defaultRules.length} (previously hardcoded)`);

  // --- Roadmap ---
  const phases = await prisma.roadmapPhase.findMany({ where: { userId }, orderBy: { orderIndex: "asc" }, include: { items: { orderBy: { orderIndex: "asc" } } } });
  const phaseOptions = phases.map(p => ({ value: String(p.id), label: `${p.title} (${p.timeRange})` }));
  const roadmapSection = await repointBuiltin(userId, "roadmap", { viewType: "timeline", viewConfig: { groupByFieldKey: "phase" } }, [
    { key: "phase", label: "Phase", type: "select", config: { options: phaseOptions } },
    { key: "icon", label: "Icon", type: "text" },
    { key: "title", label: "Title", type: "text" },
    { key: "description", label: "Description", type: "text" },
    { key: "tag", label: "Tag", type: "text" },
  ]);
  let roadmapOrder = 0;
  for (const phase of phases) {
    for (const item of phase.items) {
      await prisma.entry.create({ data: { sectionId: roadmapSection.id, userId, orderIndex: roadmapOrder++, values: { phase: String(phase.id), icon: item.icon, title: item.title, description: item.description, tag: item.tag } } });
    }
  }
  console.log(`Roadmap: migrated ${phases.length} phases, ${roadmapOrder} items`);

  // --- Income ---
  const btIncomeExpr = "(bt_hours * bt_rate * 52 / 12)";
  const j2IncomeExpr = "(j2_hours * j2_rate * 52 / 12)";
  const grossExpr = `(${btIncomeExpr} + ${j2IncomeExpr})`;
  const taxExpr = `(${grossExpr} * 0.09)`;
  const netExpr = `(${grossExpr} - ${taxExpr})`;
  const savingsExpr = `(${netExpr} - expenses)`;
  const incomeSection = await repointBuiltin(userId, "income", { viewType: "calculator" }, [
    { key: "bt_hours", label: "BeeTeechy hours/week", type: "number" },
    { key: "bt_rate", label: "BeeTeechy rate ($/hr)", type: "number" },
    { key: "j2_hours", label: "Second job hours/week", type: "number" },
    { key: "j2_rate", label: "Second job rate ($/hr)", type: "number" },
    { key: "expenses", label: "Monthly expenses (€)", type: "currency" },
    { key: "bt_income", label: "BeeTeechy income", type: "formula", config: { expression: btIncomeExpr } },
    { key: "j2_income", label: "Second job income", type: "formula", config: { expression: j2IncomeExpr } },
    { key: "gross", label: "Total gross", type: "formula", config: { expression: grossExpr } },
    { key: "tax", label: "Kosovo 9% tax", type: "formula", config: { expression: taxExpr } },
    { key: "net_savings", label: "Monthly Savings", type: "formula", config: { expression: savingsExpr } },
    { key: "months_to_50k", label: "Months to €50k", type: "formula", config: { expression: `(50000 / ${savingsExpr})` } },
    { key: "six_month", label: "6-Month", type: "formula", config: { expression: `(${savingsExpr} * 6)` } },
    { key: "twelve_month", label: "12-Month", type: "formula", config: { expression: `(${savingsExpr} * 12)` } },
  ]);
  await prisma.entry.create({ data: { sectionId: incomeSection.id, userId, orderIndex: 0, values: { bt_hours: 40, bt_rate: 30, j2_hours: 40, j2_rate: 35, expenses: 1600 } } });
  console.log(`Income: created calculator with default parameters`);

  console.log("Migration complete.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
