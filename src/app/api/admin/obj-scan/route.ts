import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { LocationType } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

const ACCESS_COOKIE = 'navme_admin_access';

type Vertex = { x: number; y: number; z: number };
type Bounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
};
type GroupScan = {
  name: string;
  category: 'room' | 'door' | 'wall' | 'object';
  faceCount: number;
  center: Vertex | null;
  bounds: Bounds | null;
};

type ObstacleZone = {
  id: string;
  name: string;
  category: 'wall' | 'door' | 'object';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  faceCount: number;
};

type ScanResult = {
  vertexCount: number;
  faceCount: number;
  groupCount: number;
  bounds: Bounds;
  rooms: GroupScan[];
  doors: GroupScan[];
  walls: GroupScan[];
  objects: GroupScan[];
  obstacleZones: ObstacleZone[];
};

function sanitizeCode(input: string) {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

function sanitizeFileName(input: string) {
  const cleaned = input.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.length > 120 ? cleaned.slice(cleaned.length - 120) : cleaned;
}

function classifyGroup(name: string): 'room' | 'door' | 'wall' | 'object' {
  const value = name.toLowerCase();
  if (/(wall|partition|barrier|column|pillar|beam)/.test(value)) {
    return 'wall';
  }
  if (/(door|entrance|entry|exit|gate|portal|stair|lift|elevator)/.test(value)) {
    return 'door';
  }
  if (/(room|library|class|classroom|lab|office|hall|shop|store|canteen|block)/.test(value)) {
    return 'room';
  }
  return 'object';
}

function classifyLocationType(name: string): LocationType {
  const value = name.toLowerCase();
  if (/(exit|door|gate|entrance|entry)/.test(value)) return LocationType.EXIT;
  if (/(class|classroom)/.test(value)) return LocationType.CLASSROOM;
  if (/(office|admin)/.test(value)) return LocationType.OFFICE;
  if (/(lab|laboratory)/.test(value)) return LocationType.LAB;
  if (/(store|shop|library|canteen|food)/.test(value)) return LocationType.STORE;
  return LocationType.OTHER;
}

function parseFaceIndexes(line: string) {
  const parts = line.split(/\s+/).slice(1);
  const indexes: number[] = [];
  for (const part of parts) {
    const [vertexIndexRaw] = part.split('/');
    const vertexIndex = Number.parseInt(vertexIndexRaw ?? '', 10);
    if (Number.isFinite(vertexIndex) && vertexIndex !== 0) {
      indexes.push(vertexIndex);
    }
  }
  return indexes;
}

function parseObj(text: string): ScanResult {
  const lines = text.split(/\r?\n/);
  const vertices: Vertex[] = [];
  const groups = new Map<
    string,
    {
      faceCount: number;
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
      minZ: number;
      maxZ: number;
      hasPoint: boolean;
    }
  >();

  let currentGroup = 'default';
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  let faceCount = 0;

  const touchGroup = (name: string) => {
    if (!groups.has(name)) {
      groups.set(name, {
        faceCount: 0,
        minX: Number.POSITIVE_INFINITY,
        maxX: Number.NEGATIVE_INFINITY,
        minY: Number.POSITIVE_INFINITY,
        maxY: Number.NEGATIVE_INFINITY,
        minZ: Number.POSITIVE_INFINITY,
        maxZ: Number.NEGATIVE_INFINITY,
        hasPoint: false,
      });
    }
    return groups.get(name)!;
  };

  touchGroup(currentGroup);

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('g ') || line.startsWith('o ')) {
      const next = line.slice(2).trim();
      if (next) {
        currentGroup = next;
        touchGroup(currentGroup);
      }
      continue;
    }

    if (line.startsWith('v ')) {
      const [, xRaw, yRaw, zRaw] = line.split(/\s+/);
      const x = Number.parseFloat(xRaw ?? '0');
      const y = Number.parseFloat(yRaw ?? '0');
      const z = Number.parseFloat(zRaw ?? '0');
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
      vertices.push({ x, y, z });
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      continue;
    }

    if (line.startsWith('f ')) {
      faceCount += 1;
      const group = touchGroup(currentGroup);
      group.faceCount += 1;
      const indexes = parseFaceIndexes(line);
      for (const rawIndex of indexes) {
        const index = rawIndex > 0 ? rawIndex - 1 : vertices.length + rawIndex;
        const vertex = vertices[index];
        if (!vertex) continue;
        group.hasPoint = true;
        if (vertex.x < group.minX) group.minX = vertex.x;
        if (vertex.x > group.maxX) group.maxX = vertex.x;
        if (vertex.y < group.minY) group.minY = vertex.y;
        if (vertex.y > group.maxY) group.maxY = vertex.y;
        if (vertex.z < group.minZ) group.minZ = vertex.z;
        if (vertex.z > group.maxZ) group.maxZ = vertex.z;
      }
    }
  }

  if (vertices.length === 0) {
    throw new Error('No vertices found in the uploaded OBJ file.');
  }

  const scannedGroups: GroupScan[] = Array.from(groups.entries())
    .filter(([, value]) => value.faceCount > 0)
    .map(([name, value]) => {
      const category = classifyGroup(name);
      const center = value.hasPoint
        ? {
            x: (value.minX + value.maxX) / 2,
            y: (value.minY + value.maxY) / 2,
            z: (value.minZ + value.maxZ) / 2,
          }
        : null;
      const groupBounds = value.hasPoint
        ? {
            minX: value.minX,
            maxX: value.maxX,
            minY: value.minY,
            maxY: value.maxY,
            minZ: value.minZ,
            maxZ: value.maxZ,
          }
        : null;
      return { name, category, faceCount: value.faceCount, center, bounds: groupBounds };
    })
    .sort((a, b) => b.faceCount - a.faceCount)
    .slice(0, 400);

  const obstacleZones: ObstacleZone[] = scannedGroups
    .filter((item) => item.bounds && item.category !== 'room')
    .map((item, index) => {
      const category: ObstacleZone['category'] =
        item.category === 'wall' ? 'wall' : item.category === 'door' ? 'door' : 'object';
      return {
        id: `obstacle-${index + 1}`,
        name: item.name,
        category,
        xMin: normalizePoint((item.bounds as Bounds).minX, minX, maxX),
        xMax: normalizePoint((item.bounds as Bounds).maxX, minX, maxX),
        yMin: normalizePoint((item.bounds as Bounds).minZ, minZ, maxZ),
        yMax: normalizePoint((item.bounds as Bounds).maxZ, minZ, maxZ),
        faceCount: item.faceCount,
      };
    })
    .slice(0, 240);

  return {
    vertexCount: vertices.length,
    faceCount,
    groupCount: scannedGroups.length,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
    rooms: scannedGroups.filter((item) => item.category === 'room'),
    doors: scannedGroups.filter((item) => item.category === 'door'),
    walls: scannedGroups.filter((item) => item.category === 'wall'),
    objects: scannedGroups.filter((item) => item.category === 'object'),
    obstacleZones,
  };
}

function normalizePoint(value: number, min: number, max: number) {
  const range = Math.max(max - min, 0.0001);
  const normalized = ((value - min) / range) * 100;
  return Number.parseFloat(Math.max(1, Math.min(99, normalized)).toFixed(2));
}

function buildLocationPayload(scan: ScanResult) {
  const primary = [...scan.rooms, ...scan.doors].slice(0, 250);
  const picked =
    primary.length > 0
      ? primary
      : scan.objects
          .filter((item) => item.center)
          .sort((a, b) => b.faceCount - a.faceCount)
          .slice(0, 120)
          .map((item, index) => ({
            ...item,
            name: item.name?.trim() ? item.name : `Detected Zone ${index + 1}`,
            category: 'room' as const,
          }));
  const used = new Map<string, number>();

  return picked
    .filter((item) => item.center)
    .map((item) => {
      const baseName = item.name.trim() || (item.category === 'door' ? 'Door' : 'Room');
      const current = (used.get(baseName) ?? 0) + 1;
      used.set(baseName, current);
      const name = current === 1 ? baseName : `${baseName} ${current}`;
      const center = item.center as Vertex;
      return {
        name,
        type: classifyLocationType(item.name),
        x: normalizePoint(center.x, scan.bounds.minX, scan.bounds.maxX),
        y: normalizePoint(center.z, scan.bounds.minZ, scan.bounds.maxZ),
        description: `Detected ${item.category} from OBJ group: ${item.name}`,
      };
    });
}

function makeScanSummary(scan: ScanResult) {
  return {
    scannedAt: new Date().toISOString(),
    vertexCount: scan.vertexCount,
    faceCount: scan.faceCount,
    groupCount: scan.groupCount,
    detectedRooms: scan.rooms.length,
    detectedDoors: scan.doors.length,
    detectedWalls: scan.walls.length,
    detectedObjects: scan.objects.length,
    obstacleZones: scan.obstacleZones,
    bounds: scan.bounds,
    topRooms: scan.rooms.slice(0, 30),
    topDoors: scan.doors.slice(0, 30),
    topWalls: scan.walls.slice(0, 30),
    topObjects: scan.objects.slice(0, 40),
  };
}

export async function POST(request: NextRequest) {
  try {
    const allowed = request.cookies.get(ACCESS_COOKIE)?.value === 'granted';
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }

    const formData = await request.formData();
    const name = String(formData.get('name') ?? '').trim();
    const rawCode = String(formData.get('code') ?? '').trim();
    const address = String(formData.get('address') ?? '').trim() || null;
    const file = formData.get('file');

    if (!name || !rawCode) {
      return NextResponse.json({ error: 'Building name and code are required' }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'OBJ file is required' }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith('.obj')) {
      return NextResponse.json({ error: 'Only .obj files are supported' }, { status: 400 });
    }

    const code = sanitizeCode(rawCode);
    if (!code) {
      return NextResponse.json({ error: 'Invalid building code format' }, { status: 400 });
    }

    const text = await file.text();
    const scan = parseObj(text);
    const scanSummary = makeScanSummary(scan);

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'models');
    await mkdir(uploadsDir, { recursive: true });

    const stampedName = `${Date.now()}-${sanitizeFileName(file.name)}`;
    const absolutePath = path.join(uploadsDir, stampedName);
    const publicUrl = `/uploads/models/${stampedName}`;

    const arrayBuffer = await file.arrayBuffer();
    await writeFile(absolutePath, Buffer.from(arrayBuffer));

    const building = await prisma.building.upsert({
      where: { code },
      update: {
        name,
        address,
        objModelUrl: publicUrl,
        objSourceName: file.name,
        scanSummaryJson: JSON.stringify(scanSummary),
      },
      create: {
        name,
        code,
        address,
        objModelUrl: publicUrl,
        objSourceName: file.name,
        scanSummaryJson: JSON.stringify(scanSummary),
      },
    });

    const floor = await prisma.floor.upsert({
      where: {
        buildingId_level: {
          buildingId: building.id,
          level: 1,
        },
      },
      update: {
        name: `${name} Main Floor`,
      },
      create: {
        buildingId: building.id,
        level: 1,
        name: `${name} Main Floor`,
      },
    });

    const locationData = buildLocationPayload(scan);

    await prisma.location.deleteMany({ where: { floorId: floor.id } });
    if (locationData.length > 0) {
      await prisma.location.createMany({
        data: locationData.map((item) => ({
          floorId: floor.id,
          name: item.name,
          type: item.type,
          x: item.x,
          y: item.y,
          description: item.description,
        })),
      });
    }

    return NextResponse.json({
      message: 'OBJ uploaded, scanned, and published to the website',
      building: {
        id: building.id,
        name: building.name,
        code: building.code,
        objModelUrl: building.objModelUrl,
      },
      scan: {
        vertexCount: scan.vertexCount,
        faceCount: scan.faceCount,
        rooms: scan.rooms.length,
        doors: scan.doors.length,
        walls: scan.walls.length,
        objects: scan.objects.length,
        obstacleZones: scan.obstacleZones.length,
      },
      generatedLocations: locationData.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to scan OBJ file' },
      { status: 500 }
    );
  }
}
