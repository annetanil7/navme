import { NextResponse } from "next/server";
import { NavMode } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  userId: z.string().optional(),
  fromLocationId: z.string().optional(),
  toLocationId: z.string().optional(),
  destinationText: z.string().optional(),
  mode: z.nativeEnum(NavMode).default(NavMode.MANUAL),
});

function buildPath() {
  return [
    { x: 10, y: 85, label: "Start" },
    { x: 28, y: 70, label: "Turn Left" },
    { x: 42, y: 58, label: "Corridor" },
    { x: 64, y: 46, label: "Continue" },
    { x: 82, y: 30, label: "Destination" },
  ];
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    let resolvedUserId = parsed.data.userId;
    if (resolvedUserId) {
      const existingUser = await prisma.user.findUnique({ where: { id: resolvedUserId } });
      if (!existingUser) {
        resolvedUserId = undefined;
      }
    }

    if (!resolvedUserId) {
      const fallbackUser = await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
      if (!fallbackUser) {
        return NextResponse.json({ error: "No users available for navigation" }, { status: 400 });
      }
      resolvedUserId = fallbackUser.id;
    }

    let resolvedDestinationId = parsed.data.toLocationId;

    if (!resolvedDestinationId && parsed.data.destinationText) {
      const location = await prisma.location.findFirst({
        where: {
          name: { contains: parsed.data.destinationText },
        },
      });
      resolvedDestinationId = location?.id;
    }

    const path = buildPath();

    const navigationLog = await prisma.navigationLog.create({
      data: {
        userId: resolvedUserId,
        fromLocationId: parsed.data.fromLocationId,
        toLocationId: resolvedDestinationId,
        mode: parsed.data.mode,
        pathJson: JSON.stringify(path),
        status: "STARTED",
      },
    });

    return NextResponse.json({
      message: "Navigation initiated",
      navigationLogId: navigationLog.id,
      path,
    });
  } catch {
    return NextResponse.json({ error: "Navigation failed" }, { status: 500 });
  }
}
