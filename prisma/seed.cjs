// prisma/seed.cjs
require("dotenv").config({ path: ".env.local" });

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding users...");
  const password = await bcrypt.hash("ChangeMe123!", 10);

  const directors = [
    { name: "GB Director", email: "gb@company.com", code: "GB" },
    { name: "MS Director", email: "ms@company.com", code: "MS" },
    { name: "PA Director", email: "pa@company.com", code: "PA" },
    { name: "SM Director", email: "sm@company.com", code: "SM" },
  ];

  for (const d of directors) {
    await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        name: d.name,
        email: d.email,
        password,
        role: "DIRECTOR",
        directorCode: d.code,
        isActive: true,
      },
    });
  }

  const analysts = ["kavya", "kaushal", "prafull"];
  for (const name of analysts) {
    await prisma.user.upsert({
      where: { email: `${name}@company.com` },
      update: {},
      create: {
        name: name.charAt(0).toUpperCase() + name.slice(1),
        email: `${name}@company.com`,
        password,
        role: "ANALYST",
        isActive: true,
      },
    });
  }

  console.log("✅ Seed completed successfully");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
