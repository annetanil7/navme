'use client';

import Link from 'next/link';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { BuildingWalkthroughViewer } from '@/components/ar/building-walkthrough-viewer';
import styles from './page.module.css';

type Vertex = { x: number; y: number; z: number };
type Bounds = { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
type SemanticCategory = 'room' | 'door' | 'wall' | 'object';
type SemanticGroup = {
  id: string;
  name: string;
  category: SemanticCategory;
  faceCount: number;
  bounds: Bounds;
};
type ObjScan = {
  name: string;
  vertexCount: number;
  faceCount: number;
  groupCount: number;
  detectedRooms: number;
  detectedDoors: number;
  detectedWalls: number;
  detectedObjects: number;
  groups: string[];
  semanticGroups: SemanticGroup[];
  bounds: Bounds;
  verticesSample: Vertex[];
};
type Marker = { id: string; name: string; x: number; y: number; z: number };
type LocationTypeValue = 'CLASSROOM' | 'OFFICE' | 'LAB' | 'STORE' | 'CANTEEN' | 'EXIT' | 'OTHER';
type EditableLocation = { id: string; name: string; type: LocationTypeValue; x: number; y: number };

const locationTypeOptions: LocationTypeValue[] = ['CLASSROOM', 'OFFICE', 'LAB', 'STORE', 'CANTEEN', 'EXIT', 'OTHER'];

const MAP_WIDTH = 940;
const MAP_HEIGHT = 500;
const MAP_PADDING = 26;

function classifySemanticGroup(name: string): SemanticCategory {
  const value = name.toLowerCase();
  if (/(wall|walls|partition|barrier|column|pillar|beam)/.test(value)) return 'wall';
  if (/(door|doors|entrance|entry|exit|gate|portal|stair|lift|elevator)/.test(value)) return 'door';
  if (/(room|library|class|classroom|lab|office|hall|shop|store|canteen|block)/.test(value)) return 'room';
  return 'object';
}

function parseFaceIndexes(line: string) {
  const values = line.split(/\s+/).slice(1);
  const indexes: number[] = [];
  for (const value of values) {
    const [vertexRaw] = value.split('/');
    const index = Number.parseInt(vertexRaw ?? '', 10);
    if (Number.isFinite(index) && index !== 0) {
      indexes.push(index);
    }
  }
  return indexes;
}

function parseObjFile(fileName: string, text: string): ObjScan {
  const lines = text.split(/\r?\n/);
  const vertices: Vertex[] = [];
  const groupStats = new Map<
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
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  let faceCount = 0;
  let currentGroup = 'default';

  const touchGroup = (groupName: string) => {
    if (!groupStats.has(groupName)) {
      groupStats.set(groupName, {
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
    return groupStats.get(groupName)!;
  };

  touchGroup(currentGroup);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('g ') || line.startsWith('o ')) {
      const name = line.slice(2).trim();
      if (name) {
        currentGroup = name;
        touchGroup(currentGroup);
      }
      continue;
    }

    if (line.startsWith('v ')) {
      const [, xValue, yValue, zValue] = line.split(/\s+/);
      const x = Number.parseFloat(xValue ?? '0');
      const y = Number.parseFloat(yValue ?? '0');
      const z = Number.parseFloat(zValue ?? '0');
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        vertices.push({ x, y, z });
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      continue;
    }

    if (line.startsWith('f ')) {
      faceCount += 1;
      const group = touchGroup(currentGroup);
      group.faceCount += 1;

      const indexes = parseFaceIndexes(line);
      for (const rawIndex of indexes) {
        const vertexIndex = rawIndex > 0 ? rawIndex - 1 : vertices.length + rawIndex;
        const vertex = vertices[vertexIndex];
        if (!vertex) continue;
        group.hasPoint = true;
        if (vertex.x < group.minX) group.minX = vertex.x;
        if (vertex.x > group.maxX) group.maxX = vertex.x;
        if (vertex.y < group.minY) group.minY = vertex.y;
        if (vertex.y > group.maxY) group.maxY = vertex.y;
        if (vertex.z < group.minZ) group.minZ = vertex.z;
        if (vertex.z > group.maxZ) group.maxZ = vertex.z;
      }
      continue;
    }
  }

  if (vertices.length === 0) {
    throw new Error('No vertices found in this OBJ file. Please upload a valid mesh.');
  }

  const step = Math.max(1, Math.floor(vertices.length / 2600));
  const verticesSample = vertices.filter((_, index) => index % step === 0);
  const semanticGroups = Array.from(groupStats.entries())
    .filter(([, group]) => group.faceCount > 0 && group.hasPoint)
    .map(([name, group], index) => ({
      id: `semantic-${index + 1}`,
      name,
      category: classifySemanticGroup(name),
      faceCount: group.faceCount,
      bounds: {
        minX: group.minX,
        maxX: group.maxX,
        minY: group.minY,
        maxY: group.maxY,
        minZ: group.minZ,
        maxZ: group.maxZ,
      },
    }))
    .sort((a, b) => b.faceCount - a.faceCount)
    .slice(0, 180);

  const detectedRooms = semanticGroups.filter((item) => item.category === 'room').length;
  const detectedDoors = semanticGroups.filter((item) => item.category === 'door').length;
  const detectedWalls = semanticGroups.filter((item) => item.category === 'wall').length;
  const detectedObjects = semanticGroups.filter((item) => item.category === 'object').length;

  return {
    name: fileName,
    vertexCount: vertices.length,
    faceCount,
    groupCount: semanticGroups.length,
    detectedRooms,
    detectedDoors,
    detectedWalls,
    detectedObjects,
    groups: semanticGroups.map((item) => item.name).slice(0, 14),
    semanticGroups,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
    verticesSample,
  };
}

function projectToMap(vertex: Vertex, bounds: Bounds) {
  const rangeX = Math.max(bounds.maxX - bounds.minX, 0.0001);
  const rangeZ = Math.max(bounds.maxZ - bounds.minZ, 0.0001);
  const normalizedX = (vertex.x - bounds.minX) / rangeX;
  const normalizedZ = (vertex.z - bounds.minZ) / rangeZ;
  const px = MAP_PADDING + normalizedX * (MAP_WIDTH - MAP_PADDING * 2);
  const py = MAP_PADDING + (1 - normalizedZ) * (MAP_HEIGHT - MAP_PADDING * 2);
  return { px, py };
}

function projectBoundsToMap(box: Bounds, bounds: Bounds) {
  const topLeft = projectToMap({ x: box.minX, y: bounds.minY, z: box.maxZ }, bounds);
  const bottomRight = projectToMap({ x: box.maxX, y: bounds.minY, z: box.minZ }, bounds);
  const x = Math.min(topLeft.px, bottomRight.px);
  const y = Math.min(topLeft.py, bottomRight.py);
  const width = Math.max(Math.abs(bottomRight.px - topLeft.px), 3);
  const height = Math.max(Math.abs(bottomRight.py - topLeft.py), 3);
  return { x, y, width, height };
}

function unprojectFromMap(px: number, py: number, bounds: Bounds) {
  const rangeX = Math.max(bounds.maxX - bounds.minX, 0.0001);
  const rangeZ = Math.max(bounds.maxZ - bounds.minZ, 0.0001);
  const normalizedX = Math.max(0, Math.min(1, (px - MAP_PADDING) / (MAP_WIDTH - MAP_PADDING * 2)));
  const normalizedZ = Math.max(0, Math.min(1, 1 - (py - MAP_PADDING) / (MAP_HEIGHT - MAP_PADDING * 2)));

  return {
    x: bounds.minX + normalizedX * rangeX,
    y: bounds.minY,
    z: bounds.minZ + normalizedZ * rangeZ,
  };
}

function getDirectionLabel(start: Marker | null, end: Marker | null) {
  if (!start || !end) return 'Select start and destination markers to preview direction.';
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  if (Math.abs(dx) > Math.abs(dz)) return dx >= 0 ? 'Turn Right' : 'Turn Left';
  return 'Go Straight';
}

export default function AdminPage() {
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [password, setPassword] = useState('');
  const [accessError, setAccessError] = useState('');

  const [scan, setScan] = useState<ObjScan | null>(null);
  const [objFile, setObjFile] = useState<File | null>(null);
  const [localObjPreviewUrl, setLocalObjPreviewUrl] = useState<string | null>(null);
  const [uploadMessage, setUploadMessage] = useState('Upload an OBJ file to scan and generate layout.');
  const [buildingName, setBuildingName] = useState('Library Building');
  const [buildingCode, setBuildingCode] = useState('LIB-01');
  const [buildingAddress, setBuildingAddress] = useState('Campus - Central Block');
  const [publishing, setPublishing] = useState(false);
  const [markerName, setMarkerName] = useState('Shop A');
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [startMarkerId, setStartMarkerId] = useState('');
  const [endMarkerId, setEndMarkerId] = useState('');
  const [publishedBuildingId, setPublishedBuildingId] = useState('');
  const [editableLocations, setEditableLocations] = useState<EditableLocation[]>([]);
  const [savingCorrections, setSavingCorrections] = useState(false);
  const [correctionMessage, setCorrectionMessage] = useState('');

  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    let mounted = true;
    const checkAccess = async () => {
      try {
        const response = await fetch('/api/admin/access', { cache: 'no-store' });
        const data = (await response.json()) as { authorized?: boolean };
        if (mounted) setAuthorized(Boolean(data.authorized));
      } catch {
        if (mounted) setAuthorized(false);
      } finally {
        if (mounted) setCheckingAccess(false);
      }
    };

    void checkAccess();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (localObjPreviewUrl) {
        URL.revokeObjectURL(localObjPreviewUrl);
      }
    };
  }, [localObjPreviewUrl]);

  const startMarker = markers.find((item) => item.id === startMarkerId) ?? null;
  const endMarker = markers.find((item) => item.id === endMarkerId) ?? null;
  const directionText = getDirectionLabel(startMarker, endMarker);

  const markerMap = useMemo(() => {
    if (!scan) return [] as Array<Marker & { px: number; py: number }>;
    return markers.map((marker) => ({ ...marker, ...projectToMap(marker, scan.bounds) }));
  }, [markers, scan]);

  const startPoint = markerMap.find((item) => item.id === startMarkerId) ?? null;
  const endPoint = markerMap.find((item) => item.id === endMarkerId) ?? null;

  async function unlockAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccessError('');

    const response = await fetch('/api/admin/access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });

    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setAccessError(data.error ?? 'Failed to unlock admin page');
      return;
    }

    setAuthorized(true);
    setPassword('');
  }

  async function lockAdmin() {
    await fetch('/api/admin/access', { method: 'DELETE' });
    setAuthorized(false);
  }

  async function loadEditableLocations(buildingId: string) {
    try {
      const response = await fetch('/api/buildings', { cache: 'no-store' });
      const data = (await response.json()) as {
        buildings?: Array<{
          id: string;
          floors: Array<{ level: number; locations: EditableLocation[] }>;
        }>;
      };

      if (!response.ok) {
        setCorrectionMessage('Failed to load detected locations for correction.');
        return;
      }

      const building = (data.buildings ?? []).find((item) => item.id === buildingId);
      const floor = building?.floors?.sort((a, b) => a.level - b.level)?.[0];
      setEditableLocations((floor?.locations ?? []).map((location) => ({
        id: location.id,
        name: location.name,
        type: location.type,
        x: location.x,
        y: location.y,
      })));
    } catch {
      setCorrectionMessage('Unable to load detected locations right now.');
    }
  }

  function onObjUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.obj')) {
      setObjFile(null);
      if (localObjPreviewUrl) {
        URL.revokeObjectURL(localObjPreviewUrl);
      }
      setLocalObjPreviewUrl(null);
      setUploadMessage('Please upload a valid OBJ file (.obj).');
      return;
    }

    if (localObjPreviewUrl) {
      URL.revokeObjectURL(localObjPreviewUrl);
    }

    setObjFile(file);
    setLocalObjPreviewUrl(URL.createObjectURL(file));

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const result = parseObjFile(file.name, text);
        setScan(result);
        setMarkers([]);
        setStartMarkerId('');
        setEndMarkerId('');
        setPublishedBuildingId('');
        setEditableLocations([]);
        setCorrectionMessage('');
        setUploadMessage('OBJ scanned successfully. Click the layout to place shop/location markers.');
      } catch (error) {
        setScan(null);
        if (localObjPreviewUrl) {
          URL.revokeObjectURL(localObjPreviewUrl);
        }
        setLocalObjPreviewUrl(null);
        setUploadMessage(error instanceof Error ? error.message : 'Failed to parse OBJ file.');
      }
    };
    reader.readAsText(file);
  }

  async function publishObjToWebsite() {
    if (!objFile) {
      setUploadMessage('Upload an OBJ file first.');
      return;
    }

    const safeName = buildingName.trim();
    const safeCode = buildingCode.trim();
    if (!safeName || !safeCode) {
      setUploadMessage('Building name and building code are required to publish.');
      return;
    }

    setPublishing(true);
    try {
      const payload = new FormData();
      payload.set('name', safeName);
      payload.set('code', safeCode);
      payload.set('address', buildingAddress.trim());
      payload.set('file', objFile);

      const response = await fetch('/api/admin/obj-scan', {
        method: 'POST',
        body: payload,
      });

      const data = (await response.json()) as {
        error?: string;
        message?: string;
        generatedLocations?: number;
        building?: { id?: string };
      };

      if (!response.ok) {
        setUploadMessage(data.error ?? 'Failed to publish OBJ scan to website.');
        return;
      }

      const generated = data.generatedLocations ?? 0;
      setUploadMessage(`${data.message ?? 'OBJ published successfully.'} ${generated} locations generated for main website.`);
      const publishedId = data.building?.id ?? '';
      if (publishedId) {
        setPublishedBuildingId(publishedId);
        setCorrectionMessage('Auto-detected locations loaded. Review labels and save corrections.');
        await loadEditableLocations(publishedId);
      }
    } catch {
      setUploadMessage('Failed to publish OBJ scan due to network or server error.');
    } finally {
      setPublishing(false);
    }
  }

  function updateEditableLocation(
    locationId: string,
    updates: Partial<Pick<EditableLocation, 'name' | 'type'>>
  ) {
    setEditableLocations((prev) =>
      prev.map((location) =>
        location.id === locationId
          ? { ...location, ...updates }
          : location
      )
    );
  }

  async function saveLocationCorrections() {
    if (!publishedBuildingId || editableLocations.length === 0) {
      setCorrectionMessage('Publish and detect locations first, then save corrections.');
      return;
    }

    setSavingCorrections(true);
    setCorrectionMessage('Saving corrected room/door labels...');
    try {
      const response = await fetch('/api/admin/location-corrections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buildingId: publishedBuildingId,
          locations: editableLocations.map((location) => ({
            id: location.id,
            name: location.name,
            type: location.type,
          })),
        }),
      });

      const data = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) {
        setCorrectionMessage(data.error ?? 'Failed to save corrections.');
        return;
      }

      setCorrectionMessage(data.message ?? 'Corrections saved successfully.');
      await loadEditableLocations(publishedBuildingId);
    } catch {
      setCorrectionMessage('Unable to save corrections due to a network error.');
    } finally {
      setSavingCorrections(false);
    }
  }

  function addMarkerFromMap(event: React.MouseEvent<SVGSVGElement>) {
    if (!scan || !svgRef.current) return;
    const name = markerName.trim();
    if (!name) {
      setUploadMessage('Enter a marker name before placing a location.');
      return;
    }

    const rect = svgRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * MAP_HEIGHT;
    const world = unprojectFromMap(x, y, scan.bounds);

    setMarkers((prev) => [
      ...prev,
      {
        id: `m_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name,
        ...world,
      },
    ]);
    setUploadMessage(`Placed marker: ${name}`);
  }

  function removeMarker(markerId: string) {
    setMarkers((prev) => prev.filter((item) => item.id !== markerId));
    if (startMarkerId === markerId) setStartMarkerId('');
    if (endMarkerId === markerId) setEndMarkerId('');
  }

  if (checkingAccess) {
    return (
      <main className={styles.page}>
        <div className={styles.shell}>
          <section className={styles.lockCard}>
            <p className={styles.kicker}>Admin Access</p>
            <h1 className={styles.title}>Checking access...</h1>
          </section>
        </div>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className={styles.page}>
        <div className={styles.shell}>
          <section className={styles.lockCard}>
            <p className={styles.kicker}>Admin Access Required</p>
            <h1 className={styles.title}>Unlock NavMe Configuration Console</h1>
            <p className={styles.subtitle}>
              Enter admin password to upload OBJ files, configure location markers, and generate directional layout previews.
            </p>
            <form className={styles.lockForm} onSubmit={unlockAdmin}>
              <label htmlFor="admin-password" className={styles.label}>
                Admin Password
              </label>
              <input
                id="admin-password"
                className={styles.input}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                required
              />
              <button type="submit" className={styles.primaryBtn}>
                Unlock Admin
              </button>
            </form>
            {accessError && <p className={styles.errorText}>{accessError}</p>}
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <p className={styles.kicker}>Admin Console</p>
          <h1 className={styles.title}>OBJ Layout Scanner & Navigation Configuration</h1>
          <p className={styles.subtitle}>
            Upload your OBJ building model, scan geometry, mark shops/locations on layout, and preview directional arrow guidance similar to a 3D navigation configuration view.
          </p>
          <div className={styles.headerActions}>
            <Link href="/" className={styles.ghostBtn}>Back to Website</Link>
            <Link href="/ar-navigation" className={styles.ghostBtn}>Open Start NavMe</Link>
            <button className={styles.ghostBtn} onClick={lockAdmin}>Lock Admin</button>
          </div>
        </header>

        <section className={styles.grid}>
          <aside className={styles.controlPanel}>
            <h2 className={styles.sectionTitle}>1) Upload & Scan OBJ</h2>
            <label className={styles.uploadBox}>
              <input type="file" accept=".obj" onChange={onObjUpload} />
              <span>Upload OBJ File</span>
            </label>

            <label className={styles.label} htmlFor="building-name">Building Name</label>
            <input
              id="building-name"
              className={styles.input}
              value={buildingName}
              onChange={(event) => setBuildingName(event.target.value)}
              placeholder="Library Building"
            />

            <label className={styles.label} htmlFor="building-code">Building Code</label>
            <input
              id="building-code"
              className={styles.input}
              value={buildingCode}
              onChange={(event) => setBuildingCode(event.target.value)}
              placeholder="LIB-01"
            />

            <label className={styles.label} htmlFor="building-address">Address / Area</label>
            <input
              id="building-address"
              className={styles.input}
              value={buildingAddress}
              onChange={(event) => setBuildingAddress(event.target.value)}
              placeholder="Campus - Central Block"
            />

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={publishObjToWebsite}
              disabled={publishing}
            >
              {publishing ? 'Publishing...' : 'Publish Scan to Main Website'}
            </button>
            <p className={styles.statusText}>{uploadMessage}</p>

            <h2 className={styles.sectionTitle}>1b) Correct Auto-detected Rooms & Doors</h2>
            <p className={styles.helper}>
              Publish the scan, then refine detected room/door labels and types before users view them on the main website.
            </p>
            <div className={styles.correctionList}>
              {editableLocations.length === 0 ? (
                <p className={styles.placeholderInline}>
                  {publishedBuildingId
                    ? 'Scan published, but no editable locations were detected yet. Try Reload or upload a clearer OBJ grouping.'
                    : 'No detected locations loaded yet. Publish a scan first.'}
                </p>
              ) : (
                editableLocations.map((location) => (
                  <div key={location.id} className={styles.correctionRow}>
                    <input
                      className={styles.input}
                      value={location.name}
                      onChange={(event) => updateEditableLocation(location.id, { name: event.target.value })}
                      placeholder="Location name"
                    />
                    <select
                      className={styles.select}
                      value={location.type}
                      onChange={(event) => updateEditableLocation(location.id, { type: event.target.value as LocationTypeValue })}
                    >
                      {locationTypeOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <p className={styles.correctionMeta}>x: {location.x.toFixed(1)}%, y: {location.y.toFixed(1)}%</p>
                  </div>
                ))
              )}
            </div>
            <div className={styles.correctionActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={saveLocationCorrections}
                disabled={savingCorrections || editableLocations.length === 0}
              >
                {savingCorrections ? 'Saving Corrections...' : 'Save Label Corrections'}
              </button>
              {!!publishedBuildingId && (
                <button
                  type="button"
                  className={styles.ghostBtn}
                  onClick={() => loadEditableLocations(publishedBuildingId)}
                  disabled={savingCorrections}
                >
                  Reload Detected Locations
                </button>
              )}
            </div>
            {correctionMessage && <p className={styles.statusText}>{correctionMessage}</p>}

            {scan && (
              <div className={styles.scanInfo}>
                <p><strong>File:</strong> {scan.name}</p>
                <p><strong>Vertices:</strong> {scan.vertexCount.toLocaleString()}</p>
                <p><strong>Faces:</strong> {scan.faceCount.toLocaleString()}</p>
                <p><strong>Groups:</strong> {scan.groupCount}</p>
                <p><strong>Detected Walls:</strong> {scan.detectedWalls}</p>
                <p><strong>Detected Objects:</strong> {scan.detectedObjects}</p>
                <p><strong>Detected Doors:</strong> {scan.detectedDoors}</p>
                <p><strong>Detected Rooms:</strong> {scan.detectedRooms}</p>
                <p><strong>Bounds X:</strong> {scan.bounds.minX.toFixed(2)} to {scan.bounds.maxX.toFixed(2)}</p>
                <p><strong>Bounds Z:</strong> {scan.bounds.minZ.toFixed(2)} to {scan.bounds.maxZ.toFixed(2)}</p>
                {scan.groups.length > 0 && <p><strong>Detected Groups:</strong> {scan.groups.join(', ')}</p>}
              </div>
            )}

            <h2 className={styles.sectionTitle}>2) Add Shop / Location Markers</h2>
            <label className={styles.label} htmlFor="marker-name">Marker Name</label>
            <input
              id="marker-name"
              className={styles.input}
              value={markerName}
              onChange={(event) => setMarkerName(event.target.value)}
              placeholder="e.g., Store 101"
            />
            <p className={styles.helper}>Click any point on the layout map to place this marker.</p>

            <h2 className={styles.sectionTitle}>3) Navigation Path Configuration</h2>
            <label className={styles.label} htmlFor="start-marker">Start Location</label>
            <select id="start-marker" className={styles.select} value={startMarkerId} onChange={(event) => setStartMarkerId(event.target.value)}>
              <option value="">Select start marker</option>
              {markers.map((marker) => <option key={marker.id} value={marker.id}>{marker.name}</option>)}
            </select>

            <label className={styles.label} htmlFor="end-marker">Destination</label>
            <select id="end-marker" className={styles.select} value={endMarkerId} onChange={(event) => setEndMarkerId(event.target.value)}>
              <option value="">Select destination marker</option>
              {markers.map((marker) => <option key={marker.id} value={marker.id}>{marker.name}</option>)}
            </select>

            <div className={styles.directionCard}>
              <p className={styles.kicker}>Computed Direction</p>
              <h3>{directionText}</h3>
              <p>Use this configuration to drive arrow logic in the Start NavMe camera view.</p>
            </div>
          </aside>

          <section className={styles.visualPanel}>
            <h2 className={styles.sectionTitle}>Live OBJ 3D Preview</h2>
            <BuildingWalkthroughViewer
              objUrl={localObjPreviewUrl}
              buildingName={buildingName.trim() || 'Uploaded Building'}
            />

            <h2 className={styles.sectionTitle}>Scanned Layout Map (Top View)</h2>
            <div className={styles.mapFrame}>
              {scan ? (
                <svg ref={svgRef} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} className={styles.mapSvg} onClick={addMarkerFromMap}>
                  <defs>
                    <marker id="arrowhead" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto">
                      <polygon points="0 0, 10 4, 0 8" fill="#ff4d4f" />
                    </marker>
                  </defs>
                  <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="#f8f7f3" />
                  {scan.semanticGroups.map((group) => {
                    const box = projectBoundsToMap(group.bounds, scan.bounds);
                    const semanticClass =
                      group.category === 'wall'
                        ? styles.semanticZone_wall
                        : group.category === 'door'
                          ? styles.semanticZone_door
                          : group.category === 'room'
                            ? styles.semanticZone_room
                            : styles.semanticZone_object;

                    return (
                      <rect
                        key={group.id}
                        x={box.x}
                        y={box.y}
                        width={box.width}
                        height={box.height}
                        className={`${styles.semanticZone} ${semanticClass}`}
                      >
                        <title>{`${group.name} (${group.category})`}</title>
                      </rect>
                    );
                  })}
                  {scan.verticesSample.map((vertex, index) => {
                    const { px, py } = projectToMap(vertex, scan.bounds);
                    return <circle key={index} cx={px} cy={py} r="0.75" fill="rgba(17,17,17,0.28)" />;
                  })}
                  {startPoint && endPoint && (
                    <line x1={startPoint.px} y1={startPoint.py} x2={endPoint.px} y2={endPoint.py} stroke="#ff4d4f" strokeWidth="4" strokeDasharray="9 6" markerEnd="url(#arrowhead)" />
                  )}
                  {markerMap.map((marker) => (
                    <g key={marker.id}>
                      <circle cx={marker.px} cy={marker.py} r="8" fill="#111" />
                      <circle cx={marker.px} cy={marker.py} r="4" fill="#fff" />
                      <text x={marker.px + 10} y={marker.py - 8} className={styles.mapLabel}>{marker.name}</text>
                    </g>
                  ))}
                </svg>
              ) : (
                <div className={styles.placeholder}>Upload an OBJ file to generate your layout map.</div>
              )}
            </div>
            {scan && (
              <div className={styles.semanticLegend}>
                <span><i className={`${styles.legendSwatch} ${styles.legendWall}`} />Walls</span>
                <span><i className={`${styles.legendSwatch} ${styles.legendDoor}`} />Doors</span>
                <span><i className={`${styles.legendSwatch} ${styles.legendObject}`} />Objects</span>
                <span><i className={`${styles.legendSwatch} ${styles.legendRoom}`} />Rooms</span>
              </div>
            )}

            <h2 className={styles.sectionTitle}>Configuration Arrow View</h2>
            <div className={styles.arrowPreview}>
              <div className={styles.arrowCompass}>{directionText.includes('Left') ? '←' : directionText.includes('Right') ? '→' : '↑'}</div>
              <div>
                <p className={styles.kicker}>Direction Preview</p>
                <p className={styles.previewText}>{directionText}</p>
                <p className={styles.previewSubtext}>
                  {startMarker && endMarker
                    ? `From ${startMarker.name} to ${endMarker.name}`
                    : 'Pick both start and destination markers to generate navigation direction.'}
                </p>
              </div>
            </div>

            <h2 className={styles.sectionTitle}>Saved Markers</h2>
            <div className={styles.markerList}>
              {markers.length === 0 && <p className={styles.placeholderInline}>No markers yet.</p>}
              {markers.map((marker) => (
                <div key={marker.id} className={styles.markerItem}>
                  <div>
                    <p className={styles.markerName}>{marker.name}</p>
                    <p className={styles.markerCoord}>X: {marker.x.toFixed(2)}, Y: {marker.y.toFixed(2)}, Z: {marker.z.toFixed(2)}</p>
                  </div>
                  <button className={styles.removeBtn} onClick={() => removeMarker(marker.id)}>Remove</button>
                </div>
              ))}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}
