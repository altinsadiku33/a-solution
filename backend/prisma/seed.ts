import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "password123";

interface FieldSpec {
  key: string;
  label: string;
  type: string;
  config?: object;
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
  return prisma.sectionDef.create({
    data: {
      userId, key, name, icon, viewType, viewConfig, orderIndex,
      fields: { create: fields.map((f, i) => ({ ...f, config: f.config ?? {}, orderIndex: i })) },
    },
  });
}

async function main() {
  // Clear existing data - cascades to SectionDef/FieldDef/Entry and the
  // legacy Goal/Check/Principle/RoadmapPhase/RoadmapItem/ScheduleBlock/Savings
  // tables via onDelete: Cascade on their userId relation.
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const user = await prisma.user.create({
    data: { email: DEMO_EMAIL, name: "Demo User", passwordHash },
  });
  const userId = user.id;

  // --- Home (fixed route, always present) ---
  await prisma.sectionDef.create({
    data: { userId, key: "home", name: "Home", route: "/", orderIndex: 0 },
  });

  // --- Goals ---
  const goalsSection = await createSection(userId, "goals", "Goals", "🎯", "list", {}, [
    { key: "title", label: "Title", type: "text" },
    { key: "description", label: "Description", type: "text" },
    { key: "icon", label: "Icon", type: "text" },
    { key: "tag", label: "Tag", type: "text" },
    { key: "tagColor", label: "Color", type: "select", config: { options: ["accent", "blue", "gold", "coral", "teal", "pink", "amber"].map(c => ({ value: c, label: c })) } },
    { key: "target", label: "Target", type: "text" },
    { key: "progress", label: "Progress", type: "percent" },
  ], 1);
  const goals = [
    { title: "Launch the business", description: "Register the company and open a business bank account.", icon: "🏢", tag: "Priority 1", tagColor: "accent", target: "Q2 2026", progress: 0 },
    { title: "Land a second income stream", description: "Freelance or part-time work alongside the main job.", icon: "🔍", tag: "Priority 2", tagColor: "blue", target: "Q3 2026", progress: 10 },
    { title: "Build an emergency fund", description: "3-6 months of expenses saved.", icon: "🏦", tag: "Priority 3", tagColor: "gold", target: "Q4 2026", progress: 20 },
    { title: "Get healthier", description: "Consistent exercise and better sleep.", icon: "💪", tag: "Ongoing", tagColor: "teal", target: "Ongoing", progress: 30 },
  ];
  for (const [i, g] of goals.entries()) {
    await prisma.entry.create({ data: { sectionId: goalsSection.id, userId, orderIndex: i, values: g } });
  }

  // --- Actions (checks) ---
  const actionsSection = await createSection(userId, "actions", "Actions", "✅", "grid_by_day", { groupByFieldKey: "category" }, [
    { key: "category", label: "Category", type: "select", config: { options: [{ value: "week", label: "This Week" }, { value: "month", label: "This Month" }] } },
    { key: "label", label: "Label", type: "text" },
    { key: "completed", label: "Done", type: "boolean" },
  ], 2);
  const actions = [
    { category: "week", label: "Draft the business plan" },
    { category: "week", label: "Research registration requirements" },
    { category: "week", label: "Update the resume" },
    { category: "month", label: "Open a business bank account" },
    { category: "month", label: "Set up bookkeeping" },
  ];
  for (const [i, a] of actions.entries()) {
    await prisma.entry.create({ data: { sectionId: actionsSection.id, userId, orderIndex: i, values: { ...a, completed: false } } });
  }

  // --- Roadmap ---
  const roadmapPhases = [
    { value: "foundation", label: "Foundation (Now → Q2 2026)" },
    { value: "execution", label: "Execution (Q2 → Q4 2026)" },
    { value: "expansion", label: "Expansion (2027+)" },
  ];
  const roadmapSection = await createSection(userId, "roadmap", "Roadmap", "🗺️", "timeline", { groupByFieldKey: "phase" }, [
    { key: "phase", label: "Phase", type: "select", config: { options: roadmapPhases } },
    { key: "icon", label: "Icon", type: "text" },
    { key: "title", label: "Title", type: "text" },
    { key: "description", label: "Description", type: "text" },
    { key: "tag", label: "Tag", type: "text" },
  ], 3);
  const roadmapItems = [
    { phase: "foundation", icon: "🏢", title: "Register the business", description: "Handle the paperwork and legal setup", tag: "Q2 2026" },
    { phase: "foundation", icon: "🏦", title: "Open a business bank account", description: "Separate business and personal finances", tag: "Q2 2026" },
    { phase: "execution", icon: "⚡", title: "Ramp up income", description: "Grow both income streams in parallel", tag: "Q3 2026" },
    { phase: "expansion", icon: "🚀", title: "Scale up", description: "Hire help, take on bigger projects", tag: "2027" },
  ];
  for (const [i, item] of roadmapItems.entries()) {
    await prisma.entry.create({ data: { sectionId: roadmapSection.id, userId, orderIndex: i, values: item } });
  }

  // --- Rhythm (weekly schedule) ---
  const rhythmSection = await createSection(userId, "rhythm", "Rhythm", "🗓️", "grid_by_day", { groupByFieldKey: "day" }, [
    { key: "day", label: "Day", type: "select", config: { options: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => ({ value: d, label: d })) } },
    { key: "label", label: "Label", type: "text" },
    { key: "colorKey", label: "Color", type: "select", config: { options: ["accent", "blue", "teal", "amber", "pink", "coral", "gold", "muted"].map(c => ({ value: c, label: c })) } },
  ], 4);
  const rhythmBlocks = [
    { day: "Mon", label: "Work 8h", colorKey: "accent" },
    { day: "Mon", label: "Gym", colorKey: "teal" },
    { day: "Wed", label: "Work 8h", colorKey: "accent" },
    { day: "Wed", label: "Gym", colorKey: "teal" },
    { day: "Fri", label: "Work 8h", colorKey: "accent" },
    { day: "Sat", label: "Rest", colorKey: "muted" },
    { day: "Sun", label: "Plan next week", colorKey: "amber" },
  ];
  for (const [i, b] of rhythmBlocks.entries()) {
    await prisma.entry.create({ data: { sectionId: rhythmSection.id, userId, orderIndex: i, values: b } });
  }

  // --- Principles ---
  const principlesSection = await createSection(userId, "principles", "Principles", "📌", "list", {}, [
    { key: "icon", label: "Icon", type: "text" },
    { key: "title", label: "Title", type: "text" },
    { key: "description", label: "Description", type: "text" },
  ], 5);
  const principles = [
    { icon: "🏋️", title: "Exercise is non-negotiable", description: "3-4x per week minimum." },
    { icon: "📋", title: "Sunday = plan the week", description: "Review, reflect, set intentions." },
  ];
  for (const [i, p] of principles.entries()) {
    await prisma.entry.create({ data: { sectionId: principlesSection.id, userId, orderIndex: i, values: p } });
  }

  // --- Savings ---
  const savingsSection = await createSection(userId, "savings", "Savings", "💰", "calculator", {}, [
    { key: "current", label: "Current", type: "currency" },
    { key: "target", label: "Target", type: "currency" },
    { key: "percent", label: "Progress", type: "formula", config: { expression: "(current / target) * 100" } },
  ], 6);
  await prisma.entry.create({ data: { sectionId: savingsSection.id, userId, orderIndex: 0, values: { current: 0, target: 20000 } } });

  const milestonesSection = await createSection(userId, "savings-milestones", "Savings Milestones", "🏁", "list", {}, [
    { key: "label", label: "Label", type: "text" },
    { key: "amount", label: "Amount", type: "currency" },
    { key: "timeline", label: "Timeline", type: "text" },
  ], 7);
  const milestones = [
    { label: "Emergency Fund", amount: 5000, timeline: "~3 months" },
    { label: "First Milestone", amount: 10000, timeline: "Q4 2026" },
    { label: "Target", amount: 20000, timeline: "2027" },
  ];
  for (const [i, m] of milestones.entries()) {
    await prisma.entry.create({ data: { sectionId: milestonesSection.id, userId, orderIndex: i, values: m } });
  }

  const rulesSection = await createSection(userId, "savings-rules", "Financial Rules", "📜", "list", {}, [
    { key: "rule", label: "Rule", type: "text" },
  ], 8);
  const rules = [
    "Pay yourself first — save before you spend",
    "Track every expense for at least one month",
    "Automate savings transfers",
  ];
  for (const [i, r] of rules.entries()) {
    await prisma.entry.create({ data: { sectionId: rulesSection.id, userId, orderIndex: i, values: { rule: r } } });
  }

  // --- Income calculator ---
  const job1Expr = "(job1_hours * job1_rate * 52 / 12)";
  const job2Expr = "(job2_hours * job2_rate * 52 / 12)";
  const grossExpr = `(${job1Expr} + ${job2Expr})`;
  const taxExpr = `(${grossExpr} * 0.15)`;
  const netExpr = `(${grossExpr} - ${taxExpr})`;
  const savingsExpr = `(${netExpr} - expenses)`;
  const incomeSection = await createSection(userId, "income", "Income", "💵", "calculator", {}, [
    { key: "job1_hours", label: "Job 1 hours/week", type: "number" },
    { key: "job1_rate", label: "Job 1 rate ($/hr)", type: "number" },
    { key: "job2_hours", label: "Job 2 hours/week", type: "number" },
    { key: "job2_rate", label: "Job 2 rate ($/hr)", type: "number" },
    { key: "expenses", label: "Monthly expenses (€)", type: "currency" },
    { key: "job1_income", label: "Job 1 income", type: "formula", config: { expression: job1Expr } },
    { key: "job2_income", label: "Job 2 income", type: "formula", config: { expression: job2Expr } },
    { key: "gross", label: "Total gross", type: "formula", config: { expression: grossExpr } },
    { key: "tax", label: "Estimated tax", type: "formula", config: { expression: taxExpr } },
    { key: "net_savings", label: "Monthly Savings", type: "formula", config: { expression: savingsExpr } },
  ], 9);
  await prisma.entry.create({ data: { sectionId: incomeSection.id, userId, orderIndex: 0, values: { job1_hours: 40, job1_rate: 30, job2_hours: 0, job2_rate: 0, expenses: 1500 } } });

  console.log("Database seeded successfully");
  console.log(`Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
