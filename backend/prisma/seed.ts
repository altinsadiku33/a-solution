import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.roadmapItem.deleteMany();
  await prisma.roadmapPhase.deleteMany();
  await prisma.scheduleBlock.deleteMany();
  await prisma.principle.deleteMany();
  await prisma.check.deleteMany();
  await prisma.goal.deleteMany();
  await prisma.savings.deleteMany();
  await prisma.user.deleteMany();

  // --- Create demo user ---
  const passwordHash = await bcrypt.hash("password123", 12);
  const user = await prisma.user.create({
    data: {
      email: "altin@asolution.dev",
      name: "Altin Berisha",
      passwordHash,
    },
  });
  const userId = user.id;

  // --- Goals ---
  const goals = [
    { title: "Register A Solution SHPK", description: "Register LLC at ARBK Kosovo. ~€100–150, 2–3 weeks.", icon: "🏢", tag: "Priority 1", tagColor: "accent", target: "Q2 2026", progress: 0, orderIndex: 0, userId },
    { title: "Land second remote job", description: "40hrs/week alongside BeeTeechy. Target $35/hr+.", icon: "🔍", tag: "Priority 2", tagColor: "blue", target: "May 2026", progress: 10, orderIndex: 1, userId },
    { title: "Buy land in Prishtina", description: "Secure property for future flat construction.", icon: "🏗️", tag: "Priority 3", tagColor: "gold", target: "Q3 2026", progress: 0, orderIndex: 2, userId },
    { title: "Secure flat in Prishtina", description: "€50k target. Own apartment by age 28.", icon: "🏠", tag: "Priority 4", tagColor: "coral", target: "Q4 2026", progress: 0, orderIndex: 3, userId },
    { title: "Cut to 78kg", description: "From 85kg. 1800 kcal / 120g protein / noon–6pm window.", icon: "💪", tag: "Ongoing", tagColor: "teal", target: "Ongoing", progress: 0, orderIndex: 4, userId },
    { title: "Relationship & Life", description: "Fiancée time, padel 2x/week, life balance.", icon: "❤️", tag: "Ongoing", tagColor: "pink", target: "Ongoing", progress: 60, orderIndex: 5, userId },
  ];
  for (const goal of goals) {
    await prisma.goal.create({ data: goal });
  }

  // --- Checks (Actions) ---
  const checks = [
    { label: "Research ARBK registration process", category: "week", orderIndex: 0, userId },
    { label: "Prepare SHPK documents", category: "week", orderIndex: 1, userId },
    { label: "Apply to 3 remote positions", category: "week", orderIndex: 2, userId },
    { label: "Update LinkedIn headline & experience", category: "week", orderIndex: 3, userId },
    { label: "Hit macros 5/7 days", category: "week", orderIndex: 4, userId },
    { label: "Complete SHPK registration", category: "month", orderIndex: 0, userId },
    { label: "Open Wise Business account", category: "month", orderIndex: 1, userId },
    { label: "Open local business bank account", category: "month", orderIndex: 2, userId },
    { label: "Hire accountant", category: "month", orderIndex: 3, userId },
    { label: "Send 20+ job applications", category: "month", orderIndex: 4, userId },
    { label: "Complete 4 weeks training", category: "month", orderIndex: 5, userId },
  ];
  for (const check of checks) {
    await prisma.check.create({ data: check });
  }

  // --- Savings ---
  await prisma.savings.create({
    data: { current: 0, target: 80000, userId },
  });

  // --- Roadmap Phases ---
  const phase1 = await prisma.roadmapPhase.create({
    data: { title: "Foundation", tag: "Active", tagColor: "accent", timeRange: "Now → June 2026", status: "active", orderIndex: 0, userId },
  });
  const phase2 = await prisma.roadmapPhase.create({
    data: { title: "Execution", tag: "Up Next", tagColor: "blue", timeRange: "June → December 2026", status: "next", orderIndex: 1, userId },
  });
  const phase3 = await prisma.roadmapPhase.create({
    data: { title: "Expansion", tag: "Future", tagColor: "gray", timeRange: "2027+", status: "future", orderIndex: 2, userId },
  });

  // --- Roadmap Items ---
  const roadmapItems = [
    { icon: "🏢", title: "Register A Solution SHPK at ARBK Kosovo", description: "~€100–150, 2–3 weeks processing time", tag: "Q2 2026", phaseId: phase1.id, orderIndex: 0 },
    { icon: "🏦", title: "Open Wise Business + local bank account", description: "Business banking for professional invoicing", tag: "Apr 2026", phaseId: phase1.id, orderIndex: 1 },
    { icon: "🔍", title: "Launch second remote job search", description: 'Upwork / Toptal / Contra / Wellfound / LinkedIn — emphasize "already working US remote hours"', tag: "Now", phaseId: phase1.id, orderIndex: 2 },
    { icon: "💳", title: "Migrate BeeTeechy payments to A Solution", description: "Route all income through your SHPK", tag: "May 2026", phaseId: phase1.id, orderIndex: 3 },
    { icon: "⚡", title: "Run 80hrs/week across both jobs", description: "$9,600–$12,800/mo gross income target", tag: "Jun–Dec", phaseId: phase2.id, orderIndex: 0 },
    { icon: "🏗️", title: "Buy land in Prishtina", description: "Secure property in Q3 2026", tag: "Q3 2026", phaseId: phase2.id, orderIndex: 1 },
    { icon: "🏠", title: "Secure flat in Prishtina", description: "Close on apartment Q4 2026", tag: "Q4 2026", phaseId: phase2.id, orderIndex: 2 },
    { icon: "🚀", title: "A Solution becomes real agency", description: "Hire Kosovo dev, take own clients", tag: "2027", phaseId: phase3.id, orderIndex: 0 },
    { icon: "🚗", title: "Car upgrade", description: "After flat is secured", tag: "2027+", phaseId: phase3.id, orderIndex: 1 },
  ];
  for (const item of roadmapItems) {
    await prisma.roadmapItem.create({ data: item });
  }

  // --- Schedule Blocks ---
  const scheduleData: { day: string; label: string; colorKey: string; orderIndex: number; userId: number }[] = [
    { day: "Mon", label: "BeeTeechy 8h", colorKey: "accent", orderIndex: 0, userId },
    { day: "Mon", label: "Gym", colorKey: "teal", orderIndex: 1, userId },
    { day: "Mon", label: "Job apps 1h", colorKey: "blue", orderIndex: 2, userId },
    { day: "Tue", label: "BeeTeechy 8h", colorKey: "accent", orderIndex: 0, userId },
    { day: "Tue", label: "Padel", colorKey: "teal", orderIndex: 1, userId },
    { day: "Tue", label: "Job apps 1h", colorKey: "blue", orderIndex: 2, userId },
    { day: "Wed", label: "BeeTeechy 8h", colorKey: "accent", orderIndex: 0, userId },
    { day: "Wed", label: "Gym", colorKey: "teal", orderIndex: 1, userId },
    { day: "Wed", label: "LLC admin", colorKey: "amber", orderIndex: 2, userId },
    { day: "Thu", label: "BeeTeechy 8h", colorKey: "accent", orderIndex: 0, userId },
    { day: "Thu", label: "Padel", colorKey: "teal", orderIndex: 1, userId },
    { day: "Thu", label: "Job apps 1h", colorKey: "blue", orderIndex: 2, userId },
    { day: "Fri", label: "BeeTeechy 8h", colorKey: "accent", orderIndex: 0, userId },
    { day: "Fri", label: "Gym", colorKey: "teal", orderIndex: 1, userId },
    { day: "Fri", label: "Job apps 1h", colorKey: "blue", orderIndex: 2, userId },
    { day: "Sat", label: "Fiancée time", colorKey: "pink", orderIndex: 0, userId },
    { day: "Sat", label: "Gym", colorKey: "teal", orderIndex: 1, userId },
    { day: "Sat", label: "Rest", colorKey: "muted", orderIndex: 2, userId },
    { day: "Sun", label: "Week review", colorKey: "amber", orderIndex: 0, userId },
    { day: "Sun", label: "Plan next week", colorKey: "amber", orderIndex: 1, userId },
    { day: "Sun", label: "Rest", colorKey: "muted", orderIndex: 2, userId },
  ];
  for (const block of scheduleData) {
    await prisma.scheduleBlock.create({ data: block });
  }

  // --- Principles ---
  const principles = [
    { icon: "🏋️", title: "Gym is non-negotiable", description: "4x per week minimum. No excuses.", orderIndex: 0, userId },
    { icon: "🎾", title: "Padel is mental reset", description: "2x per week. Competitive outlet.", orderIndex: 1, userId },
    { icon: "❤️", title: "Saturday is fiancée time", description: "Protected. Full presence.", orderIndex: 2, userId },
    { icon: "📋", title: "Sunday = plan the week", description: "Review, reflect, set intentions.", orderIndex: 3, userId },
    { icon: "🔄", title: "Rhythm shifts after 2nd job", description: "Job apps → work blocks.", orderIndex: 4, userId },
  ];
  for (const p of principles) {
    await prisma.principle.create({ data: p });
  }

  console.log("Database seeded successfully");
  console.log(`Demo user: altin@asolution.dev / password123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
