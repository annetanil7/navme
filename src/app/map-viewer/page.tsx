"use client";

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BuildingWalkthroughViewer } from '@/components/ar/building-walkthrough-viewer';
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

type ScanSummary = {
  vertexCount: number;
  faceCount: number;
  detectedRooms: number;
  detectedDoors: number;
  detectedElements: number;
};

type Building = {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  objModelUrl?: string | null;
  scanSummaryJson?: string | null;
  floors: Floor[];
};

function parseSummary(json?: string | null): ScanSummary | null {
  if (!json) return null;
  try {
    const parsed = JSON.parse(json) as ScanSummary;
    if (typeof parsed !== 'object' || !parsed) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function MapViewerPage() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBuildings() {
      try {
        const response = await fetch('/api/buildings', { cache: 'no-store' });
        const data = (await response.json()) as { buildings?: Building[] };
        if (!response.ok) return;
        const items = data.buildings ?? [];
        setBuildings(items);
        if (items.length > 0) {
          setSelectedBuildingId(items[0].id);
        }
      } finally {
        setLoading(false);
      }
    }

    void loadBuildings();
  }, []);

  const selectedBuilding =
    buildings.find((building) => building.id === selectedBuildingId) ?? buildings[0] ?? null;
  const summary = useMemo(
    () => parseSummary(selectedBuilding?.scanSummaryJson),
    [selectedBuilding?.scanSummaryJson]
  );
  const topLocations = selectedBuilding?.floors?.[0]?.locations?.slice(0, 14) ?? [];

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/" className={styles.backLink}>
            ← Back to About Nav
          </Link>
          <p className={styles.kicker}>Main Website 3D Scanner Viewer</p>
          <h1 className={styles.title}>Select a building and walk through the full OBJ scan</h1>
          <p className={styles.subtitle}>
            Choose any uploaded building, inspect scanned rooms/doors/elements, and navigate with front/back/right/left controls.
          </p>
        </header>

        <section className={styles.grid}>
          <aside className={styles.sidebar}>
            <h2 className={styles.sectionTitle}>Building Selection</h2>
            <select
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

            {selectedBuilding && (
              <div className={styles.metaCard}>
                <p>
                  <strong>Name:</strong> {selectedBuilding.name}
                </p>
                <p>
                  <strong>Code:</strong> {selectedBuilding.code}
                </p>
                <p>
                  <strong>Address:</strong> {selectedBuilding.address || 'Not provided'}
                </p>
                <p>
                  <strong>3D Model:</strong> {selectedBuilding.objModelUrl ? 'Published' : 'Not available'}
                </p>
              </div>
            )}

            <h2 className={styles.sectionTitle}>Scanner Detection</h2>
            <div className={styles.metaCard}>
              <p>
                <strong>Vertices:</strong> {summary?.vertexCount?.toLocaleString() ?? '—'}
              </p>
              <p>
                <strong>Faces:</strong> {summary?.faceCount?.toLocaleString() ?? '—'}
              </p>
              <p>
                <strong>Rooms:</strong> {summary?.detectedRooms ?? '—'}
              </p>
              <p>
                <strong>Doors:</strong> {summary?.detectedDoors ?? '—'}
              </p>
              <p>
                <strong>Elements:</strong> {summary?.detectedElements ?? '—'}
              </p>
            </div>

            <h2 className={styles.sectionTitle}>Detected Locations</h2>
            <div className={styles.locationList}>
              {topLocations.length === 0 && <p className={styles.emptyText}>No room/door markers found yet.</p>}
              {topLocations.map((location) => (
                <div key={location.id} className={styles.locationItem}>
                  <span>{location.name}</span>
                  <span>{location.type}</span>
                </div>
              ))}
            </div>
          </aside>

          <section className={styles.viewerCol}>
            {loading ? (
              <div className={styles.loading}>Loading building scans...</div>
            ) : !selectedBuilding ? (
              <div className={styles.loading}>No building scans available. Upload an OBJ from admin.</div>
            ) : (
              <BuildingWalkthroughViewer
                objUrl={selectedBuilding.objModelUrl ?? null}
                buildingName={selectedBuilding.name}
              />
            )}
          </section>
        </section>
      </div>
    </main>
  );
}
