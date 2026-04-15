'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import styles from './page.module.css';

type Location = {
   id: string;
   name: string;
   type: string;
   x: number;
   y: number;
};

type Floor = {
   id: string;
   name: string;
   level: number;
   locations: Location[];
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

type ScanSummary = {
   obstacleZones?: ObstacleZone[];
   detectedWalls?: number;
   detectedObjects?: number;
   detectedDoors?: number;
   detectedElements?: number;
};

type Building = {
   id: string;
   name: string;
   code: string;
   scanSummaryJson?: string | null;
   floors: Floor[];
};

type GridPoint = { x: number; y: number };

type PlannedRoute = {
   path: GridPoint[];
   distanceMeters: number;
   blockedCells: boolean[][];
};

const GRID_SIZE = 48;
const CELL_METERS = 0.9;

function clamp(value: number, min: number, max: number) {
   return Math.max(min, Math.min(max, value));
}

function toGridPoint(xPercent: number, yPercent: number): GridPoint {
   return {
      x: clamp(Math.round((xPercent / 100) * (GRID_SIZE - 1)), 0, GRID_SIZE - 1),
      y: clamp(Math.round((yPercent / 100) * (GRID_SIZE - 1)), 0, GRID_SIZE - 1),
   };
}

function toPercent(point: GridPoint) {
   return {
      x: (point.x / (GRID_SIZE - 1)) * 100,
      y: (point.y / (GRID_SIZE - 1)) * 100,
   };
}

function parseSummary(raw: string | null | undefined): ScanSummary | null {
   if (!raw) return null;
   try {
      const parsed = JSON.parse(raw) as ScanSummary;
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
   } catch {
      return null;
   }
}

function makeBlockedGrid(obstacles: ObstacleZone[], start: GridPoint, end: GridPoint) {
   const blocked = Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => false));

   for (const zone of obstacles) {
      const inflate = zone.category === 'wall' ? 1 : 0;
      const x0 = clamp(Math.floor((Math.min(zone.xMin, zone.xMax) / 100) * (GRID_SIZE - 1)) - inflate, 0, GRID_SIZE - 1);
      const x1 = clamp(Math.ceil((Math.max(zone.xMin, zone.xMax) / 100) * (GRID_SIZE - 1)) + inflate, 0, GRID_SIZE - 1);
      const y0 = clamp(Math.floor((Math.min(zone.yMin, zone.yMax) / 100) * (GRID_SIZE - 1)) - inflate, 0, GRID_SIZE - 1);
      const y1 = clamp(Math.ceil((Math.max(zone.yMin, zone.yMax) / 100) * (GRID_SIZE - 1)) + inflate, 0, GRID_SIZE - 1);

      for (let y = y0; y <= y1; y += 1) {
         for (let x = x0; x <= x1; x += 1) {
            blocked[y][x] = true;
         }
      }
   }

   blocked[start.y][start.x] = false;
   blocked[end.y][end.x] = false;
   return blocked;
}

function estimate(a: GridPoint, b: GridPoint) {
   return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function planWalkableRoute(start: GridPoint, end: GridPoint, obstacles: ObstacleZone[]): PlannedRoute | null {
   const blocked = makeBlockedGrid(obstacles, start, end);
   const directions = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
   ];

   const startKey = `${start.x},${start.y}`;
   const goalKey = `${end.x},${end.y}`;

   const open = new Set<string>([startKey]);
   const cameFrom = new Map<string, string>();
   const gScore = new Map<string, number>([[startKey, 0]]);
   const fScore = new Map<string, number>([[startKey, estimate(start, end)]]);

   const parseKey = (key: string): GridPoint => {
      const [xRaw, yRaw] = key.split(',');
      return { x: Number(xRaw), y: Number(yRaw) };
   };

   while (open.size > 0) {
      let currentKey = '';
      let bestF = Number.POSITIVE_INFINITY;
      for (const key of open) {
         const value = fScore.get(key) ?? Number.POSITIVE_INFINITY;
         if (value < bestF) {
            bestF = value;
            currentKey = key;
         }
      }

      if (!currentKey) break;
      if (currentKey === goalKey) {
         const path: GridPoint[] = [];
         let cursor = currentKey;
         while (cursor) {
            path.unshift(parseKey(cursor));
            const parent = cameFrom.get(cursor);
            if (!parent) break;
            cursor = parent;
         }
         const distanceMeters = Number(((path.length - 1) * CELL_METERS).toFixed(1));
         return { path, distanceMeters, blockedCells: blocked };
      }

      open.delete(currentKey);
      const current = parseKey(currentKey);
      const currentG = gScore.get(currentKey) ?? Number.POSITIVE_INFINITY;

      for (const step of directions) {
         const next = { x: current.x + step.x, y: current.y + step.y };
         if (next.x < 0 || next.x >= GRID_SIZE || next.y < 0 || next.y >= GRID_SIZE) continue;
         if (blocked[next.y][next.x]) continue;

         const neighborKey = `${next.x},${next.y}`;
         const candidateG = currentG + 1;
         if (candidateG >= (gScore.get(neighborKey) ?? Number.POSITIVE_INFINITY)) continue;

         cameFrom.set(neighborKey, currentKey);
         gScore.set(neighborKey, candidateG);
         fScore.set(neighborKey, candidateG + estimate(next, end));
         open.add(neighborKey);
      }
   }

   return null;
}

function getArrowSymbol(from: GridPoint, to: GridPoint) {
   const dx = to.x - from.x;
   const dy = to.y - from.y;
   if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0 ? '→' : '←';
   }
   return dy > 0 ? '↓' : '↑';
}

function getArrowLabel(from: GridPoint, to: GridPoint) {
   const dx = to.x - from.x;
   const dy = to.y - from.y;
   if (Math.abs(dx) > Math.abs(dy)) {
      return dx > 0 ? 'Move Right' : 'Move Left';
   }
   return dy > 0 ? 'Move Forward' : 'Move Back';
}

function headingAngle(from: GridPoint, to: GridPoint) {
   const dx = to.x - from.x;
   const dy = to.y - from.y;
   return Math.atan2(dy, dx) * (180 / Math.PI) + 90;
}

export default function ArNavigationPage() {
   const [buildings, setBuildings] = useState<Building[]>([]);
   const [selectedBuildingId, setSelectedBuildingId] = useState('');
   const [startId, setStartId] = useState('');
   const [endId, setEndId] = useState('');
   const [walkIndex, setWalkIndex] = useState(0);
   const [isWalking, setIsWalking] = useState(false);
   const [status, setStatus] = useState('Load a building and choose start/end points.');
   const [loading, setLoading] = useState(true);

   useEffect(() => {
      async function loadBuildings() {
         try {
            const response = await fetch('/api/buildings', { cache: 'no-store' });
            const data = (await response.json()) as { buildings?: Building[] };
            const list = data.buildings ?? [];
            setBuildings(list);
            if (list.length > 0) {
               setSelectedBuildingId(list[0].id);
            }
         } finally {
            setLoading(false);
         }
      }

      void loadBuildings();
   }, []);

   const selectedBuilding =
      buildings.find((building) => building.id === selectedBuildingId) ?? buildings[0] ?? null;
   const floor = selectedBuilding?.floors?.[0] ?? null;
   const locations = floor?.locations ?? [];
   const summary = useMemo(() => parseSummary(selectedBuilding?.scanSummaryJson), [selectedBuilding?.scanSummaryJson]);
   const obstacleZones = summary?.obstacleZones ?? [];

   useEffect(() => {
      if (locations.length === 0) {
         setStartId('');
         setEndId('');
         return;
      }
      const first = locations[0]?.id ?? '';
      const second = locations[1]?.id ?? first;
      setStartId((prev) => (locations.some((item) => item.id === prev) ? prev : first));
      setEndId((prev) => (locations.some((item) => item.id === prev) ? prev : second));
   }, [locations]);

   const start = locations.find((item) => item.id === startId) ?? null;
   const end = locations.find((item) => item.id === endId) ?? null;

   const route = useMemo(() => {
      if (!start || !end) return null;
      return planWalkableRoute(toGridPoint(start.x, start.y), toGridPoint(end.x, end.y), obstacleZones);
   }, [start, end, obstacleZones]);

   useEffect(() => {
      setWalkIndex(0);
      setIsWalking(false);
   }, [selectedBuildingId, startId, endId]);

   useEffect(() => {
      if (!route || route.path.length < 2 || !isWalking) return;

      const timer = setInterval(() => {
         setWalkIndex((current) => {
            const next = Math.min(current + 1, route.path.length - 1);
            if (next >= route.path.length - 1) {
               setStatus(`Arrived at ${end?.name ?? 'destination'}.`);
               setIsWalking(false);
            }
            return next;
         });
      }, 360);

      return () => clearInterval(timer);
   }, [route, isWalking, end?.name]);

   const currentPoint = route?.path[Math.min(walkIndex, Math.max((route?.path.length ?? 1) - 1, 0))] ?? null;
   const nextPoint = route && currentPoint ? route.path[Math.min(walkIndex + 1, route.path.length - 1)] : null;
   const arrow = currentPoint && nextPoint ? getArrowSymbol(currentPoint, nextPoint) : '•';
   const arrowLabel = currentPoint && nextPoint ? getArrowLabel(currentPoint, nextPoint) : 'Ready';
   const progress = route && route.path.length > 1 ? Math.round((walkIndex / (route.path.length - 1)) * 100) : 0;

   const goStep = (delta: number) => {
      if (!route) return;
      setIsWalking(false);
      setWalkIndex((index) => clamp(index + delta, 0, route.path.length - 1));
   };

   const beginWalk = () => {
      if (!route || route.path.length < 2) {
         setStatus('No walkable route found. Try different points.');
         return;
      }
      setStatus(`Walking from ${start?.name ?? 'start'} to ${end?.name ?? 'destination'}.`);
      setIsWalking(true);
   };

   const resetWalk = () => {
      setIsWalking(false);
      setWalkIndex(0);
      setStatus('Route reset. Press Start Walk to move again.');
   };

   return (
      <main className={styles.page}>
         <nav className={styles.fixedNav}>
            <div className={styles.navContainer}>
               <Link href="/about-nav" className={styles.brand}>
                  NavMe
               </Link>
               <div className={styles.navPills}>
                  <Link href="/about-nav" className={styles.navPill}>
                     About NavMe
                  </Link>
                  <Link href="/how-it-works" className={styles.navPill}>
                     How It Works
                  </Link>
                  <span className={`${styles.navPill} ${styles.navPillActive}`}>Start NavMe</span>
               </div>
            </div>
         </nav>

         <div className={styles.shell}>
            <header className={styles.header}>
               <p className={styles.kicker}>Start NavMe</p>
               <h1 className={styles.title}>Obstacle-aware person walking preview</h1>
               <p className={styles.subtitle}>
                  Choose a building, pick start and destination points, and navigate with a blue guidance arrow through walkable paths only.
               </p>
               <div className={styles.headerActions}>
                  <Link href="/" className={styles.ghostBtn}>
                     Back to About Nav
                  </Link>
                  <Link href="/map-viewer" className={styles.ghostBtn}>
                     Open 3D Map Viewer
                  </Link>
               </div>
            </header>

            <section className={styles.grid}>
               <aside className={styles.controlPanel}>
                  <label className={styles.label} htmlFor="building">
                     Building
                  </label>
                  <select
                     id="building"
                     className={styles.select}
                     value={selectedBuildingId}
                     onChange={(event) => setSelectedBuildingId(event.target.value)}
                     disabled={buildings.length === 0}
                  >
                     {buildings.map((item) => (
                        <option key={item.id} value={item.id}>
                           {item.name} ({item.code})
                        </option>
                     ))}
                  </select>

                  <label className={styles.label} htmlFor="startPoint">
                     Start Point
                  </label>
                  <select
                     id="startPoint"
                     className={styles.select}
                     value={startId}
                     onChange={(event) => setStartId(event.target.value)}
                     disabled={locations.length === 0}
                  >
                     {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                           {location.name}
                        </option>
                     ))}
                  </select>

                  <label className={styles.label} htmlFor="endPoint">
                     Destination
                  </label>
                  <select
                     id="endPoint"
                     className={styles.select}
                     value={endId}
                     onChange={(event) => setEndId(event.target.value)}
                     disabled={locations.length === 0}
                  >
                     {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                           {location.name}
                        </option>
                     ))}
                  </select>

                  <div className={styles.actionRow}>
                     <button className={styles.primaryBtn} onClick={beginWalk}>
                        {isWalking ? 'Walking...' : 'Start Walk'}
                     </button>
                     <button className={styles.stepBtn} onClick={() => setIsWalking((prev) => !prev)}>
                        {isWalking ? 'Pause' : 'Resume'}
                     </button>
                     <button className={styles.stepBtn} onClick={resetWalk}>
                        Reset
                     </button>
                  </div>

                  <div className={styles.routeActions}>
                     <button className={styles.stepBtn} onClick={() => goStep(-1)}>
                        ← Back Step
                     </button>
                     <button className={styles.stepBtn} onClick={() => goStep(1)}>
                        Forward Step →
                     </button>
                  </div>

                  <div className={styles.directionPad}>
                     <button className={styles.padBtn} onClick={() => goStep(1)}>
                        ↑
                     </button>
                     <div className={styles.padMiddle}>
                        <button className={styles.padBtn} onClick={() => goStep(-1)}>
                           ←
                        </button>
                        <button className={styles.padBtn} onClick={() => goStep(1)}>
                           →
                        </button>
                     </div>
                     <button className={styles.padBtn} onClick={() => goStep(-1)}>
                        ↓
                     </button>
                  </div>

                  <div className={styles.statusCard}>
                     <p className={styles.statusTitle}>Walkable Path Status</p>
                     <p className={styles.statusText}>{status}</p>
                     <p className={styles.statusText}>
                        Distance: <strong>{route?.distanceMeters ?? 0} m</strong>
                     </p>
                     <p className={styles.statusText}>
                        Progress: <strong>{progress}%</strong>
                     </p>
                     <p className={styles.statusText}>
                        Obstacles: <strong>{obstacleZones.length}</strong> zones (walls, doors, objects)
                     </p>
                     {route === null && start && end && (
                        <p className={styles.errorText}>No walkable path available between selected points.</p>
                     )}
                  </div>
               </aside>

               <section className={styles.cameraPanel}>
                  <div className={styles.cameraFrame}>
                     {loading ? (
                        <div className={styles.cameraPlaceholder}>
                           <p>Loading building map data...</p>
                        </div>
                     ) : !selectedBuilding ? (
                        <div className={styles.cameraPlaceholder}>
                           <p>No building scan found.</p>
                           <p>Upload and scan an OBJ from admin first.</p>
                        </div>
                     ) : (
                        <div className={styles.mapStage}>
                           <div className={styles.gridBackground} />

                           {obstacleZones.map((zone) => {
                              const left = Math.min(zone.xMin, zone.xMax);
                              const top = Math.min(zone.yMin, zone.yMax);
                              const width = Math.max(Math.abs(zone.xMax - zone.xMin), 1.2);
                              const height = Math.max(Math.abs(zone.yMax - zone.yMin), 1.2);
                              return (
                                 <div
                                    key={zone.id}
                                    className={`${styles.obstacle} ${styles[`obstacle_${zone.category}`]}`}
                                    style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                                    title={`${zone.name} (${zone.category})`}
                                 />
                              );
                           })}

                           {route?.path.map((point, index) => {
                              const percent = toPercent(point);
                              return (
                                 <div
                                    key={`${point.x}-${point.y}-${index}`}
                                    className={styles.pathDot}
                                    style={{ left: `${percent.x}%`, top: `${percent.y}%` }}
                                 />
                              );
                           })}

                           {start && <div className={styles.startMarker} style={{ left: `${start.x}%`, top: `${start.y}%` }}>S</div>}
                           {end && <div className={styles.endMarker} style={{ left: `${end.x}%`, top: `${end.y}%` }}>D</div>}

                           {currentPoint && (
                              <>
                                 <div
                                    className={styles.personMarker}
                                    style={{
                                       left: `${toPercent(currentPoint).x}%`,
                                       top: `${toPercent(currentPoint).y}%`,
                                    }}
                                 >
                                    🧍
                                 </div>
                                 {nextPoint && (
                                    <div
                                       className={styles.blueArrow}
                                       style={{
                                          left: `${toPercent(currentPoint).x}%`,
                                          top: `${toPercent(currentPoint).y}%`,
                                          transform: `translate(-50%, -170%) rotate(${headingAngle(currentPoint, nextPoint)}deg)`,
                                       }}
                                    />
                                 )}
                              </>
                           )}
                        </div>
                     )}

                     <div className={styles.overlayTop}>
                        <span className={styles.liveDot} />
                        <span>Walkable Route Guidance</span>
                     </div>

                     <div className={styles.arrowOverlay}>
                        <div className={styles.arrowGlyph}>{arrow}</div>
                        <p className={styles.arrowLabel}>{arrowLabel}</p>
                        <p className={styles.arrowSubtext}>
                           {start?.name ?? 'Start'} → {end?.name ?? 'Destination'}
                        </p>
                     </div>
                  </div>
               </section>
            </section>
         </div>
      </main>
   );
}
