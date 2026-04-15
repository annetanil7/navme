import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  address: z.string().optional(),
});

export async function GET() {
  const buildings = await prisma.building.findMany({
    include: {
      floors: {
        include: {
          locations: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ buildings });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const building = await prisma.building.create({
      data: parsed.data,
    });

    return NextResponse.json({ message: "Building created", building }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create building" }, { status: 500 });
  }
}
