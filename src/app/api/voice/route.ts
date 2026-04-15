import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseVoiceIntent } from "@/lib/utils";

const schema = z.object({
  userId: z.string().optional(),
  command: z.string().min(2),
});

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
        return NextResponse.json({ error: "No users available for voice assistant" }, { status: 400 });
      }
      resolvedUserId = fallbackUser.id;
    }

    const intentData = parseVoiceIntent(parsed.data.command);
    let destinationLocationId: string | undefined;

    if (intentData.destination) {
      const location = await prisma.location.findFirst({
        where: {
          name: { contains: intentData.destination },
        },
      });
      destinationLocationId = location?.id;
    }

    const voice = await prisma.voiceCommand.create({
      data: {
        userId: resolvedUserId,
        transcript: parsed.data.command,
        intent: intentData.intent,
        destinationLocationId,
      },
      include: {
        destinationLocation: true,
      },
    });

    return NextResponse.json({
      message: "Voice command processed",
      intent: intentData.intent,
      destination: voice.destinationLocation?.name ?? null,
      voice,
    });
  } catch {
    return NextResponse.json({ error: "Voice processing failed" }, { status: 500 });
  }
}
