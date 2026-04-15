import { NextRequest, NextResponse } from 'next/server';
import { LocationType } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const ACCESS_COOKIE = 'navme_admin_access';

const locationTypeSchema = z.enum([
  'CLASSROOM',
  'OFFICE',
  'LAB',
  'STORE',
  'CANTEEN',
  'EXIT',
  'OTHER',
]);

const schema = z.object({
  buildingId: z.string().min(1),
  locations: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).max(80),
        type: locationTypeSchema,
      })
    )
    .min(1),
});

export async function PUT(request: NextRequest) {
  try {
    const allowed = request.cookies.get(ACCESS_COOKIE)?.value === 'granted';
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { buildingId, locations } = parsed.data;

    const floor = await prisma.floor.findFirst({
      where: { buildingId },
      orderBy: { level: 'asc' },
      select: { id: true },
    });

    if (!floor) {
      return NextResponse.json({ error: 'No floor found for this building' }, { status: 404 });
    }

    const existingLocations = await prisma.location.findMany({
      where: { floorId: floor.id },
      select: { id: true },
    });

    const allowedIds = new Set(existingLocations.map((location) => location.id));
    const invalidIds = locations.filter((location) => !allowedIds.has(location.id)).map((location) => location.id);

    if (invalidIds.length > 0) {
      return NextResponse.json({ error: 'Some locations are invalid for the selected building floor', invalidIds }, { status: 400 });
    }

    const normalizedNames = locations.map((location) => location.name.trim().toLowerCase());
    if (new Set(normalizedNames).size !== normalizedNames.length) {
      return NextResponse.json(
        { error: 'Location names must be unique within the same floor' },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      locations.map((location) =>
        prisma.location.update({
          where: { id: location.id },
          data: {
            name: location.name.trim(),
            type: location.type as LocationType,
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      message: 'Location corrections saved successfully',
      updatedCount: locations.length,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to save location corrections' }, { status: 500 });
  }
}
