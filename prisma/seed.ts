import { PrismaClient, LocationType } from "@prisma/client";
import { hashSync } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: "admin@indoor.ai" },
    update: {},
    create: {
      name: "System Admin",
      email: "admin@indoor.ai",
      passwordHash: hashSync("admin123", 10),
      role: "ADMIN",
    },
  });

  const building = await prisma.building.upsert({
    where: { code: "CAMPUS-A" },
    update: {},
    create: {
      name: "Campus Academic Block A",
      code: "CAMPUS-A",
      address: "Innovation Avenue",
    },
  });

  const floor = await prisma.floor.upsert({
    where: {
      buildingId_level: {
        buildingId: building.id,
        level: 1,
      },
    },
    update: {},
    create: {
      buildingId: building.id,
      level: 1,
      name: "First Floor",
      mapImageUrl: "/maps/floor-1.png",
    },
  });

  const locations = [
    { name: "Main Entrance", type: LocationType.OTHER, x: 8, y: 88 },
    { name: "AI Lab", type: LocationType.LAB, x: 36, y: 52 },
    { name: "Canteen", type: LocationType.CANTEEN, x: 78, y: 62 },
    { name: "Admin Office", type: LocationType.OFFICE, x: 55, y: 20 },
    { name: "Emergency Exit A", type: LocationType.EXIT, x: 95, y: 10 },
  ];

  for (const location of locations) {
    await prisma.location.upsert({
      where: {
        floorId_name: {
          floorId: floor.id,
          name: location.name,
        },
      },
      update: {
        type: location.type,
        x: location.x,
        y: location.y,
      },
      create: {
        floorId: floor.id,
        ...location,
      },
    });
  }

  console.log(`Seeded admin ${admin.email} and building ${building.name}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
