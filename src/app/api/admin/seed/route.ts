import { NextResponse } from "next/server";
import { hashSync } from "bcryptjs";
import { LocationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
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
      },
    });

    const exits = [
      { name: "Emergency Exit A", x: 95, y: 8 },
      { name: "Emergency Exit B", x: 5, y: 15 },
    ];

    for (const exit of exits) {
      await prisma.location.upsert({
        where: {
          floorId_name: {
            floorId: floor.id,
            name: exit.name,
          },
        },
        update: {
          x: exit.x,
          y: exit.y,
          type: LocationType.EXIT,
        },
        create: {
          floorId: floor.id,
          name: exit.name,
          type: LocationType.EXIT,
          x: exit.x,
          y: exit.y,
        },
      });
    }

    return NextResponse.json({
      message: "Seed complete",
      admin: { id: admin.id, email: admin.email },
      building,
      floor,
    });
  } catch {
    return NextResponse.json({ error: "Failed to seed data" }, { status: 500 });
  }
}
