import { NextResponse } from "next/server";
import { EmergencySeverity, EmergencyType, LocationType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  buildingId: z.string().min(1),
  floorId: z.string().optional(),
  type: z.nativeEnum(EmergencyType).default(EmergencyType.OTHER),
  severity: z.nativeEnum(EmergencySeverity).default(EmergencySeverity.MEDIUM),
  description: z.string().optional(),
});

export async function GET() {
  const emergencies = await prisma.emergencyEvent.findMany({
    where: { isActive: true },
    include: {
      building: true,
      floor: true,
    },
    orderBy: { startedAt: "desc" },
  });

  const exits = await prisma.location.findMany({
    where: { type: LocationType.EXIT },
    include: {
      floor: {
        include: { building: true },
      },
    },
  });

  return NextResponse.json({ emergencies, exits });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const event = await prisma.emergencyEvent.create({
      data: {
        ...parsed.data,
        isActive: true,
      },
    });

    return NextResponse.json({ message: "Emergency event created", event }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create emergency event" }, { status: 500 });
  }
}
