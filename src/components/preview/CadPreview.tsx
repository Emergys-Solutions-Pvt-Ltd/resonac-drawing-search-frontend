import React, { useState, useRef, useEffect } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  Eye, 
  EyeOff, 
  Ruler, 
  RotateCcw,
  Download
} from 'lucide-react';
import './CadPreview.css';

interface CadPreviewProps {
  url: string;
  fileName: string;
}

interface Point {
  x: number;
  y: number;
}

interface Layer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
}

const CadPreview: React.FC<CadPreviewProps> = ({ url, fileName }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // CAD Navigation State
  const [zoom, setZoom] = useState<number>(1.2);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStart = useRef<Point>({ x: 0, y: 0 });

  // Coordinates tracker
  const [cadCoords, setCadCoords] = useState<Point>({ x: 0, y: 0 });

  // Measurement State
  const [measureMode, setMeasureMode] = useState<boolean>(false);
  const [measureStart, setMeasureStart] = useState<Point | null>(null);
  const [tempMeasureEnd, setTempMeasureEnd] = useState<Point | null>(null);
  const [savedMeasurements, setSavedMeasurements] = useState<{ p1: Point; p2: Point; distance: string }[]>([]);

  // CAD Layers
  const [layers, setLayers] = useState<Layer[]>([
    { id: 'grid', name: 'Grid Lines', color: '#1f2937', visible: true },
    { id: 'outline', name: 'Outline (Walls/Shell)', color: '#ffffff', visible: true },
    { id: 'hvac', name: 'HVAC Ducting', color: '#0ea5e9', visible: true },
    { id: 'electrical', name: 'Electrical Power', color: '#eab308', visible: true },
    { id: 'annotations', name: 'Text & Labels', color: '#10b981', visible: true },
    { id: 'dimensions', name: 'Dimensions', color: '#ec4899', visible: true },
  ]);

  // Handle auto-fit size on start
  useEffect(() => {
    if (canvasRef.current && containerRef.current) {
      const resizeCanvas = () => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (canvas && container) {
          canvas.width = container.clientWidth;
          canvas.height = container.clientHeight;
          drawCAD();
        }
      };

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      return () => window.removeEventListener('resize', resizeCanvas);
    }
  }, [zoom, pan, layers, measureStart, tempMeasureEnd, savedMeasurements, fileName]);

  // Redraw whenever dependencies update
  useEffect(() => {
    drawCAD();
  }, [zoom, pan, layers, measureStart, tempMeasureEnd, savedMeasurements, fileName]);

  const toggleLayer = (layerId: string) => {
    setLayers(prev => prev.map(l => l.id === layerId ? { ...l, visible: !l.visible } : l));
  };

  // Convert client pixel position on canvas to CAD world space coordinates
  const screenToWorld = (screenX: number, screenY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    return {
      x: Math.round((screenX - centerX - pan.x) / zoom * 10), // multiplied for scale representation
      y: Math.round((centerY - screenY + pan.y) / zoom * 10)
    };
  };

  // Convert CAD world space coordinates to canvas pixel position
  const worldToScreen = (worldX: number, worldY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    return {
      x: (worldX / 10) * zoom + centerX + pan.x,
      y: centerY - (worldY / 10) * zoom + pan.y
    };
  };

  // Mouse Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (measureMode) {
      const worldPoint = screenToWorld(x, y);
      if (!measureStart) {
        setMeasureStart(worldPoint);
      } else {
        // Complete measurement
        const dx = worldPoint.x - measureStart.x;
        const dy = worldPoint.y - measureStart.y;
        const distMM = Math.sqrt(dx * dx + dy * dy);
        
        let distanceStr = '';
        if (fileName.toLowerCase().includes('imperial')) {
          const feet = (distMM / 304.8).toFixed(1);
          distanceStr = `${feet}'`;
        } else {
          const meters = (distMM / 1000).toFixed(2);
          distanceStr = `${meters} m`;
        }

        setSavedMeasurements(prev => [...prev, { p1: measureStart, p2: worldPoint, distance: distanceStr }]);
        setMeasureStart(null);
        setTempMeasureEnd(null);
      }
    } else {
      setIsDragging(true);
      dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const worldPoint = screenToWorld(x, y);
    setCadCoords(worldPoint);

    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y
      });
    } else if (measureMode && measureStart) {
      setTempMeasureEnd(worldPoint);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    let newZoom = zoom;
    if (e.deltaY < 0) {
      newZoom = Math.min(zoom * zoomFactor, 10);
    } else {
      newZoom = Math.max(zoom / zoomFactor, 0.2);
    }
    setZoom(newZoom);
  };

  const resetViewport = () => {
    setZoom(1.2);
    setPan({ x: 0, y: 0 });
    setSavedMeasurements([]);
    setMeasureStart(null);
    setTempMeasureEnd(null);
  };

  // Drawing Dispatcher
  const drawCAD = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear Screen
    ctx.fillStyle = '#040406';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const isGridVisible = layers.find(l => l.id === 'grid')?.visible;
    const isOutlineVisible = layers.find(l => l.id === 'outline')?.visible;
    const isHvacVisible = layers.find(l => l.id === 'hvac')?.visible;
    const isElectVisible = layers.find(l => l.id === 'electrical')?.visible;
    const isAnnVisible = layers.find(l => l.id === 'annotations')?.visible;
    const isDimVisible = layers.find(l => l.id === 'dimensions')?.visible;

    // 1. Draw Grid Lines
    if (isGridVisible) {
      ctx.strokeStyle = '#161b22';
      ctx.lineWidth = 1;
      
      const gridSpacing = 50 * zoom; // dynamic grid based on zoom
      const startX = (pan.x % gridSpacing) + (canvas.width / 2) % gridSpacing;
      const startY = (pan.y % gridSpacing) + (canvas.height / 2) % gridSpacing;

      // Vertical lines
      for (let x = startX - gridSpacing; x < canvas.width + gridSpacing; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }

      // Horizontal lines
      for (let y = startY - gridSpacing; y < canvas.height + gridSpacing; y += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Origin axis lines (thick axes)
      const origin = worldToScreen(0, 0);
      ctx.strokeStyle = '#30363d';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(origin.x, 0);
      ctx.lineTo(origin.x, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, origin.y);
      ctx.lineTo(canvas.width, origin.y);
      ctx.stroke();
    }

    // Deterministic hash to generate unique drawing offsets per file
    const getHash = (str: string) => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
      }
      return Math.abs(hash);
    };

    const fileSeed = getHash(fileName);
    const fnLower = fileName.toLowerCase();

    // Categorization logic
    const isCivilDrainage = fnLower.startsWith('sd-') || fnLower.includes('drainage') || fnLower.includes('catch') || fnLower.includes('silt') || fnLower.includes('inlet') || fnLower.includes('trench') || fnLower.includes('rain_garden');
    const isSanitarySewer = fnLower.startsWith('ss-') || fnLower.includes('sewer') || fnLower.includes('septic') || fnLower.includes('cleanout') || fnLower.includes('valve') || fnLower.includes('step') || fnLower.includes('grinder') || fnLower.includes('sand_filter');
    const isStreetTraffic = fnLower.startsWith('st-') || fnLower.includes('street') || fnLower.includes('traffic') || fnLower.includes('light') || fnLower.includes('signal') || fnLower.includes('cabinet') || fnLower.includes('mailbox') || fnLower.includes('barricade') || fnLower.includes('driveway') || fnLower.includes('sidewalk') || fnLower.includes('curb');
    const is3dVisualization = fnLower.includes('3d') || fnLower.includes('visualization') || fnLower.includes('condominium') || fnLower.includes('gas station') || fnLower.includes('airport') || fnLower.includes('aerial') || fnLower.includes('conference_room');
    const isGeometricPrimitive = fnLower.includes('arc_') || fnLower.includes('circle_') || fnLower.includes('ellipse_') || fnLower.includes('line_') || fnLower.includes('point2d') || fnLower.includes('point3d') || fnLower.includes('polyline');
    const isMechanicalComponent = fnLower.includes('pump') || fnLower.includes('wheel') || fnLower.includes('gripper') || fnLower.includes('shaft') || fnLower.includes('lever') || fnLower.includes('plate') || fnLower.includes('tray') || fnLower.includes('trolley') || fnLower.includes('robot') || fnLower.includes('gear') || fnLower.includes('casing') || fnLower.includes('mechanical');
    const isArchitectural = fnLower.includes('architectural') || fnLower.includes('title_block') || fnLower.includes('building');

    // Drawing Title Block helper
    const drawStampBlock = (deptName: string, docTitleStr: string) => {
      if (!isAnnVisible) return;
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1 * zoom;
      const stamp = worldToScreen(550, -650);
      const w = 850 * (zoom / 10);
      const h = 260 * (zoom / 10);

      ctx.strokeRect(stamp.x, stamp.y, w, h);
      ctx.font = `${Math.max(8, Math.round(9 * zoom))}px monospace`;
      ctx.fillStyle = '#10b981';
      ctx.fillText(`CLIENT: RESONAC CORP.`, stamp.x + 10 * zoom, stamp.y + 40 * zoom);
      ctx.fillText(`DEPT: ${deptName}`, stamp.x + 10 * zoom, stamp.y + 90 * zoom);
      ctx.fillText(`FILE: ${fileName}`, stamp.x + 10 * zoom, stamp.y + 140 * zoom);
      ctx.fillText(`DWG TYPE: ${docTitleStr.substring(0, 30)}`, stamp.x + 10 * zoom, stamp.y + 190 * zoom);
      ctx.fillText(`UNITS: ${fnLower.includes('imperial') ? 'IMPERIAL (FT-IN)' : 'METRIC (MM)'}`, stamp.x + 10 * zoom, stamp.y + 240 * zoom);
    };

    // Category 1: CIVIL & STORM DRAINAGE (SD-)
    if (isCivilDrainage) {
      const boxW = 800 + (fileSeed % 400);
      const boxH = 600 + ((fileSeed >> 2) % 300);

      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5 * zoom;
        const p1 = worldToScreen(-boxW, -boxH);
        const p2 = worldToScreen(boxW, -boxH);
        const p3 = worldToScreen(boxW, boxH);
        const p4 = worldToScreen(-boxW, boxH);
        
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.stroke();

        // Inner chamber box
        const i1 = worldToScreen(-boxW + 150, -boxH + 150);
        const i2 = worldToScreen(boxW - 150, -boxH + 150);
        const i3 = worldToScreen(boxW - 150, boxH - 150);
        const i4 = worldToScreen(-boxW + 150, boxH - 150);
        ctx.beginPath();
        ctx.moveTo(i1.x, i1.y); ctx.lineTo(i2.x, i2.y); ctx.lineTo(i3.x, i3.y); ctx.lineTo(i4.x, i4.y);
        ctx.closePath();
        ctx.stroke();

        // Inflow / Outflow Pipes
        ctx.lineWidth = 2 * zoom;
        const pipe1 = worldToScreen(-boxW - 300, 0);
        const pipe2 = worldToScreen(-boxW, 0);
        ctx.beginPath(); ctx.moveTo(pipe1.x, pipe1.y); ctx.lineTo(pipe2.x, pipe2.y); ctx.stroke();

        const pipe3 = worldToScreen(boxW, 0);
        const pipe4 = worldToScreen(boxW + 300, 0);
        ctx.beginPath(); ctx.moveTo(pipe3.x, pipe3.y); ctx.lineTo(pipe4.x, pipe4.y); ctx.stroke();

        // Grate Bars
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        for (let gx = -boxW + 200; gx <= boxW - 200; gx += 100) {
          const gStart = worldToScreen(gx, -boxH + 180);
          const gEnd = worldToScreen(gx, boxH - 180);
          ctx.beginPath(); ctx.moveTo(gStart.x, gStart.y); ctx.lineTo(gEnd.x, gEnd.y); ctx.stroke();
        }
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2 * zoom;
        // Water Flow Vectors
        const arrow1 = worldToScreen(-boxW - 200, 0);
        ctx.beginPath(); ctx.arc(arrow1.x, arrow1.y, 20 * zoom, 0, Math.PI * 2); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308';
        ctx.fillStyle = '#eab308';
        const sensorPt = worldToScreen(0, -boxH + 150);
        ctx.beginPath(); ctx.arc(sensorPt.x, sensorPt.y, 6 * zoom, 0, Math.PI * 2); ctx.fill();
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981';
        ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`;
        ctx.textAlign = 'center';
        const titlePt = worldToScreen(0, boxH + 120);
        ctx.fillText(fileName.toUpperCase().replace('.DWG', ''), titlePt.x, titlePt.y);
        const detailPt = worldToScreen(0, 0);
        ctx.fillText('SUMP CATCH BASIN & GRATE DETAIL', detailPt.x, detailPt.y);
        drawStampBlock('CIVIL & STORM DRAINAGE', 'Storm Inlet & Silt Drain');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const dLeft = worldToScreen(-boxW, boxH + 60); const dRight = worldToScreen(boxW, boxH + 60);
        ctx.beginPath(); ctx.moveTo(dLeft.x, dLeft.y); ctx.lineTo(dRight.x, dRight.y); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(`W = ${(boxW * 2 / 10).toFixed(0)} mm`, (dLeft.x + dRight.x)/2, dLeft.y - 6 * zoom);
      }
    }
    // Category 2: SANITARY SEWER (SS-)
    else if (isSanitarySewer) {
      const tankR = 600 + (fileSeed % 300);

      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * zoom;

        if (fnLower.includes('panel') || fnLower.includes('electrical')) {
          // Electrical Control Panel Box layout
          const p1 = worldToScreen(-700, -800); const p2 = worldToScreen(700, -800);
          const p3 = worldToScreen(700, 800); const p4 = worldToScreen(-700, 800);
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath(); ctx.stroke();

          // Internal relays & breakers
          for (let ry = -500; ry <= 500; ry += 250) {
            for (let rx = -500; rx <= 500; rx += 250) {
              const rPt = worldToScreen(rx, ry);
              ctx.strokeRect(rPt.x - 30 * zoom, rPt.y - 40 * zoom, 60 * zoom, 80 * zoom);
            }
          }
        } else {
          // Tank or Valve Structure
          const center = worldToScreen(0, 0);
          ctx.beginPath(); ctx.arc(center.x, center.y, tankR * (zoom / 10), 0, Math.PI * 2); ctx.stroke();

          // Inner Chamber Divider
          const cLeft = worldToScreen(-tankR, 0); const cRight = worldToScreen(tankR, 0);
          ctx.beginPath(); ctx.moveTo(cLeft.x, cLeft.y); ctx.lineTo(cRight.x, cRight.y); ctx.stroke();

          // Manhole risers
          const mh1 = worldToScreen(-tankR / 2, 0); const mh2 = worldToScreen(tankR / 2, 0);
          ctx.beginPath(); ctx.arc(mh1.x, mh1.y, 80 * (zoom / 10), 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(mh2.x, mh2.y, 80 * (zoom / 10), 0, Math.PI * 2); ctx.stroke();
        }
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 3 * zoom;
        const pIn = worldToScreen(-900, 0); const pOut = worldToScreen(900, 0);
        ctx.beginPath(); ctx.moveTo(pIn.x, pIn.y); ctx.lineTo(pOut.x, pOut.y); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308'; ctx.fillStyle = '#eab308';
        const float1 = worldToScreen(-300, -200); const float2 = worldToScreen(300, 200);
        ctx.beginPath(); ctx.arc(float1.x, float1.y, 10 * zoom, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(float2.x, float2.y, 10 * zoom, 0, Math.PI * 2); ctx.fill();
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981'; ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`; ctx.textAlign = 'center';
        const lbl = worldToScreen(0, -tankR - 100);
        ctx.fillText(fileName.toUpperCase().replace('.DWG', ''), lbl.x, lbl.y);
        drawStampBlock('SANITARY SEWER DEPT', 'Sewer System / Tank Detail');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const pt1 = worldToScreen(-tankR, 0); const pt2 = worldToScreen(tankR, 0);
        ctx.beginPath(); ctx.moveTo(pt1.x, pt1.y - 100 * zoom); ctx.lineTo(pt2.x, pt2.y - 100 * zoom); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillText(`TANK DIA = ${(tankR * 2 / 10).toFixed(0)} mm`, (pt1.x + pt2.x)/2, pt1.y - 110 * zoom);
      }
    }
    // Category 3: STREET, TRAFFIC & ROADWAY (ST-)
    else if (isStreetTraffic) {
      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * zoom;

        if (fnLower.includes('light') || fnLower.includes('pole') || fnLower.includes('lumin')) {
          // Street Light Pole & Mast Arm
          const poleBase = worldToScreen(0, -900); const poleTop = worldToScreen(0, 700);
          const mastArmEnd = worldToScreen(600, 850);
          ctx.beginPath(); ctx.moveTo(poleBase.x, poleBase.y); ctx.lineTo(poleTop.x, poleTop.y); ctx.lineTo(mastArmEnd.x, mastArmEnd.y); ctx.stroke();

          // Luminaire Fixture
          ctx.strokeRect(mastArmEnd.x - 20 * zoom, mastArmEnd.y - 10 * zoom, 40 * zoom, 20 * zoom);

          // Foundation Base
          const f1 = worldToScreen(-150, -900); const f2 = worldToScreen(150, -900);
          const f3 = worldToScreen(150, -1100); const f4 = worldToScreen(-150, -1100);
          ctx.beginPath(); ctx.moveTo(f1.x, f1.y); ctx.lineTo(f2.x, f2.y); ctx.lineTo(f3.x, f3.y); ctx.lineTo(f4.x, f4.y); ctx.closePath(); ctx.stroke();
        } else {
          // Roadway / Sidewalk / Curb Cross Section
          const r1 = worldToScreen(-1200, -200); const r2 = worldToScreen(-200, -200);
          const r3 = worldToScreen(-200, 0); const r4 = worldToScreen(200, 200);
          const r5 = worldToScreen(1200, 200);
          ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r3.x, r3.y); ctx.lineTo(r4.x, r4.y); ctx.lineTo(r5.x, r5.y); ctx.stroke();
        }
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 2 * zoom;
        const cnd1 = worldToScreen(-100, -1000); const cnd2 = worldToScreen(400, -1000);
        ctx.beginPath(); ctx.moveTo(cnd1.x, cnd1.y); ctx.lineTo(cnd2.x, cnd2.y); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308'; ctx.fillStyle = '#eab308';
        const jbox = worldToScreen(200, -1000);
        ctx.fillRect(jbox.x - 15 * zoom, jbox.y - 15 * zoom, 30 * zoom, 30 * zoom);
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981'; ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`; ctx.textAlign = 'center';
        const pLbl = worldToScreen(0, 950);
        ctx.fillText(fileName.toUpperCase().replace('.DWG', ''), pLbl.x, pLbl.y);
        drawStampBlock('STREET & TRAFFIC ENGINEERING', 'Roadway & Traffic Control');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const hBot = worldToScreen(-80, -900); const hTop = worldToScreen(-80, 700);
        ctx.beginPath(); ctx.moveTo(hBot.x, hBot.y); ctx.lineTo(hTop.x, hTop.y); ctx.stroke();
        ctx.textAlign = 'right'; ctx.fillText('H = 8.5 m (28.0\')', hBot.x - 10 * zoom, (hBot.y + hTop.y)/2);
      }
    }
    // Category 4: 3D & VISUALIZATION / SITE LAYOUT (Airport, Gas station, Condo, 3D)
    else if (is3dVisualization) {
      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * zoom;

        if (fnLower.includes('airport')) {
          // Airport Runway & Taxiway Layout
          const r1 = worldToScreen(-1600, -200); const r2 = worldToScreen(1600, -200);
          const r3 = worldToScreen(1600, 200); const r4 = worldToScreen(-1600, 200);
          ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r3.x, r3.y); ctx.lineTo(r4.x, r4.y); ctx.closePath(); ctx.stroke();

          // Centerline dashes
          ctx.setLineDash([20 * zoom, 15 * zoom]);
          const c1 = worldToScreen(-1500, 0); const c2 = worldToScreen(1500, 0);
          ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
          ctx.setLineDash([]);
        } else if (fnLower.includes('gas station') || fnLower.includes('station')) {
          // Gas Station Canopy & Pump Lanes
          const c1 = worldToScreen(-1000, -600); const c2 = worldToScreen(1000, -600);
          const c3 = worldToScreen(1000, 600); const c4 = worldToScreen(-1000, 600);
          ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.lineTo(c4.x, c4.y); ctx.closePath(); ctx.stroke();

          // Fuel Pump Islands
          const pP1 = worldToScreen(-500, -200); const pP2 = worldToScreen(500, -200);
          const pP3 = worldToScreen(-500, 200); const pP4 = worldToScreen(500, 200);
          [pP1, pP2, pP3, pP4].forEach(pt => {
            ctx.strokeRect(pt.x - 60 * zoom, pt.y - 30 * zoom, 120 * zoom, 60 * zoom);
          });
        } else {
          // 3D Wireframe Box / Isometric Structure
          const iso1 = worldToScreen(0, 600); const iso2 = worldToScreen(800, 200);
          const iso3 = worldToScreen(0, -200); const iso4 = worldToScreen(-800, 200);
          ctx.beginPath(); ctx.moveTo(iso1.x, iso1.y); ctx.lineTo(iso2.x, iso2.y); ctx.lineTo(iso3.x, iso3.y); ctx.lineTo(iso4.x, iso4.y); ctx.closePath(); ctx.stroke();

          const iso5 = worldToScreen(0, -800); const iso6 = worldToScreen(800, -1200);
          const iso7 = worldToScreen(0, -1600); const iso8 = worldToScreen(-800, -1200);
          ctx.beginPath(); ctx.moveTo(iso5.x, iso5.y); ctx.lineTo(iso6.x, iso6.y); ctx.lineTo(iso7.x, iso7.y); ctx.lineTo(iso8.x, iso8.y); ctx.closePath(); ctx.stroke();

          // Vertical columns
          [ [iso1, iso5], [iso2, iso6], [iso3, iso7], [iso4, iso8] ].forEach(([top, bot]) => {
            ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke();
          });
        }
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 2 * zoom;
        const line1 = worldToScreen(-1200, 700); const line2 = worldToScreen(1200, 700);
        ctx.beginPath(); ctx.moveTo(line1.x, line1.y); ctx.lineTo(line2.x, line2.y); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308'; ctx.fillStyle = '#eab308';
        const light1 = worldToScreen(-800, 500); const light2 = worldToScreen(800, 500);
        ctx.beginPath(); ctx.arc(light1.x, light1.y, 8 * zoom, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(light2.x, light2.y, 8 * zoom, 0, Math.PI * 2); ctx.fill();
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981'; ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`; ctx.textAlign = 'center';
        const aPt = worldToScreen(0, 800);
        ctx.fillText(fileName.toUpperCase().replace('.DWG', ''), aPt.x, aPt.y);
        drawStampBlock('3D & VISUALIZATION SITE', 'Master Site & Rendering Plan');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const s1 = worldToScreen(-1000, -700); const s2 = worldToScreen(1000, -700);
        ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillText('SITE BOUNDARY = 200.0 m', (s1.x + s2.x)/2, s1.y - 10 * zoom);
      }
    }
    // Category 5: GEOMETRIC PRIMITIVES (arc_, circle_, ellipse_, line_, point_, polyline_)
    else if (isGeometricPrimitive) {
      const primRad = 500 + (fileSeed % 300);

      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * zoom;

        if (fnLower.includes('circle')) {
          const center = worldToScreen(0, 0);
          ctx.beginPath(); ctx.arc(center.x, center.y, primRad * (zoom / 10), 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(center.x, center.y, (primRad / 2) * (zoom / 10), 0, Math.PI * 2); ctx.stroke();
        } else if (fnLower.includes('ellipse')) {
          const center = worldToScreen(0, 0);
          ctx.beginPath(); ctx.ellipse(center.x, center.y, primRad * (zoom / 10), (primRad / 2) * (zoom / 10), 0, 0, Math.PI * 2); ctx.stroke();
        } else if (fnLower.includes('arc')) {
          const center = worldToScreen(0, 0);
          ctx.beginPath(); ctx.arc(center.x, center.y, primRad * (zoom / 10), Math.PI * 0.2, Math.PI * 1.4); ctx.stroke();
        } else if (fnLower.includes('polyline') || fnLower.includes('line')) {
          const p1 = worldToScreen(-600, -400); const p2 = worldToScreen(-200, 500);
          const p3 = worldToScreen(300, 200); const p4 = worldToScreen(700, -300);
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.stroke();
        } else {
          // Point matrix
          for (let px = -600; px <= 600; px += 300) {
            for (let py = -400; py <= 400; py += 200) {
              const pt = worldToScreen(px, py);
              ctx.beginPath(); ctx.arc(pt.x, pt.y, 6 * zoom, 0, Math.PI * 2); ctx.stroke();
            }
          }
        }
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 1 * zoom;
        const ax1 = worldToScreen(-800, 0); const ax2 = worldToScreen(800, 0);
        ctx.beginPath(); ctx.moveTo(ax1.x, ax1.y); ctx.lineTo(ax2.x, ax2.y); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308'; ctx.fillStyle = '#eab308';
        const nodePt = worldToScreen(0, 0);
        ctx.beginPath(); ctx.arc(nodePt.x, nodePt.y, 8 * zoom, 0, Math.PI * 2); ctx.fill();
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981'; ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`; ctx.textAlign = 'center';
        const pText = worldToScreen(0, 650);
        ctx.fillText(`CAD TEST BENCH: ${fileName.toUpperCase()}`, pText.x, pText.y);
        drawStampBlock('CAD GEOMETRY PRIMITIVES', 'Vector Entity Validation');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const center = worldToScreen(0, 0); const radEnd = worldToScreen(primRad / 1.4, primRad / 1.4);
        ctx.beginPath(); ctx.moveTo(center.x, center.y); ctx.lineTo(radEnd.x, radEnd.y); ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillText(`R = ${(primRad / 10).toFixed(1)} mm`, radEnd.x + 10 * zoom, radEnd.y);
      }
    }
    // Category 6: MECHANICAL COMPONENTS (pump, shaft, wheel, gripper, lever, gear)
    else if (isMechanicalComponent) {
      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * zoom;

        if (fnLower.includes('shaft')) {
          // Stepped Shaft cylinder drawing
          const s1 = worldToScreen(-800, -200); const s2 = worldToScreen(-300, -300);
          const s3 = worldToScreen(300, -300); const s4 = worldToScreen(800, -200);
          const s5 = worldToScreen(800, 200); const s6 = worldToScreen(300, 300);
          const s7 = worldToScreen(-300, 300); const s8 = worldToScreen(-800, 200);

          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.lineTo(s3.x, s3.y); ctx.lineTo(s4.x, s4.y);
          ctx.lineTo(s5.x, s5.y); ctx.lineTo(s6.x, s6.y); ctx.lineTo(s7.x, s7.y); ctx.lineTo(s8.x, s8.y);
          ctx.closePath(); ctx.stroke();

          // Keyway slot
          const kw1 = worldToScreen(-100, -300); const kw2 = worldToScreen(100, -300);
          const kw3 = worldToScreen(100, -220); const kw4 = worldToScreen(-100, -220);
          ctx.beginPath(); ctx.moveTo(kw1.x, kw1.y); ctx.lineTo(kw2.x, kw2.y); ctx.lineTo(kw3.x, kw3.y); ctx.lineTo(kw4.x, kw4.y); ctx.closePath(); ctx.stroke();
        } else {
          // Gear / Flange / Wheel Component
          const center = worldToScreen(0, 0);
          ctx.beginPath(); ctx.arc(center.x, center.y, 220 * zoom, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(center.x, center.y, 100 * zoom, 0, Math.PI * 2); ctx.stroke();

          // Teeth
          const teethCount = 12 + (fileSeed % 6);
          for (let i = 0; i < teethCount; i++) {
            const angle = (i * 2 * Math.PI) / teethCount;
            const tPt1 = worldToScreen(Math.cos(angle - 0.1) * 220, Math.sin(angle - 0.1) * 220);
            const tPt2 = worldToScreen(Math.cos(angle) * 250, Math.sin(angle) * 250);
            const tPt3 = worldToScreen(Math.cos(angle + 0.1) * 220, Math.sin(angle + 0.1) * 220);
            ctx.beginPath(); ctx.moveTo(tPt1.x, tPt1.y); ctx.lineTo(tPt2.x, tPt2.y); ctx.lineTo(tPt3.x, tPt3.y); ctx.stroke();
          }
        }
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 2 * zoom;
        const center = worldToScreen(0, 0);
        ctx.beginPath(); ctx.arc(center.x, center.y, 50 * zoom, 0, Math.PI * 2); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308'; ctx.fillStyle = '#eab308';
        const sensorPt = worldToScreen(250, 0);
        ctx.beginPath(); ctx.arc(sensorPt.x, sensorPt.y, 6 * zoom, 0, Math.PI * 2); ctx.fill();
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981'; ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`; ctx.textAlign = 'center';
        const mText = worldToScreen(0, 320);
        ctx.fillText(fileName.toUpperCase().replace('.DWG', ''), mText.x, mText.y);
        drawStampBlock('MECHANICAL DESIGN DEPT', 'Machine Element Component');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const c1 = worldToScreen(-220, 0); const c2 = worldToScreen(220, 0);
        ctx.beginPath(); ctx.moveTo(c1.x, c1.y - 50 * zoom); ctx.lineTo(c2.x, c2.y - 50 * zoom); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillText('OD = 440.0 mm', (c1.x + c2.x)/2, c1.y - 60 * zoom);
      }
    }
    // Category 7: ARCHITECTURAL PLAN (Architectural, Title Block, Floor Plan)
    else if (isArchitectural) {
      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5 * zoom;
        const p1 = worldToScreen(-1500, -1000); const p2 = worldToScreen(1500, -1000);
        const p3 = worldToScreen(1500, 1000); const p4 = worldToScreen(-1500, 1000);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath(); ctx.stroke();

        // Inner walls
        const wallA1 = worldToScreen(-500, -1000); const wallA2 = worldToScreen(-500, 300);
        ctx.beginPath(); ctx.moveTo(wallA1.x, wallA1.y); ctx.lineTo(wallA2.x, wallA2.y); ctx.stroke();

        const wallB1 = worldToScreen(500, 1000); const wallB2 = worldToScreen(500, -200);
        ctx.beginPath(); ctx.moveTo(wallB1.x, wallB1.y); ctx.lineTo(wallB2.x, wallB2.y); ctx.stroke();
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 3 * zoom;
        const h1 = worldToScreen(-1200, 800); const h2 = worldToScreen(1200, 800);
        ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308'; ctx.fillStyle = '#eab308';
        const el1 = worldToScreen(-1000, -800); const el2 = worldToScreen(1000, 800);
        ctx.beginPath(); ctx.arc(el1.x, el1.y, 6 * zoom, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(el2.x, el2.y, 6 * zoom, 0, Math.PI * 2); ctx.fill();
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981'; ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`; ctx.textAlign = 'center';
        const aText = worldToScreen(0, -400);
        ctx.fillText('MAIN OFFICE & CONFERENCE FLOOR PLAN', aText.x, aText.y);
        drawStampBlock('ARCHITECTURAL DIVISION', 'Floor Plan & Structure');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const d1 = worldToScreen(-1500, 1150); const d2 = worldToScreen(1500, 1150);
        ctx.beginPath(); ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillText('30.0 m (100.0\')', (d1.x + d2.x)/2, d1.y - 8 * zoom);
      }
    }
    // Category 8: SURVEY & TOPOGRAPHIC / DEFAULT FALLBACK
    else {
      if (isOutlineVisible) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5 * zoom;
        // Wavy Contour Lines
        for (let cY = -800; cY <= 800; cY += 300) {
          ctx.beginPath();
          for (let cX = -1400; cX <= 1400; cX += 100) {
            const waveY = cY + Math.sin((cX + fileSeed) / 200) * 80;
            const pt = worldToScreen(cX, waveY);
            if (cX === -1400) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }

        // Benchmark triangles
        const bm1 = worldToScreen(-400, 200); const bm2 = worldToScreen(600, -300);
        [bm1, bm2].forEach(bm => {
          ctx.beginPath(); ctx.moveTo(bm.x, bm.y - 20 * zoom); ctx.lineTo(bm.x + 15 * zoom, bm.y + 10 * zoom); ctx.lineTo(bm.x - 15 * zoom, bm.y + 10 * zoom); ctx.closePath(); ctx.stroke();
        });
      }

      if (isHvacVisible) {
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 2 * zoom;
        const bnd1 = worldToScreen(-1200, -900); const bnd2 = worldToScreen(1200, -900);
        ctx.beginPath(); ctx.moveTo(bnd1.x, bnd1.y); ctx.lineTo(bnd2.x, bnd2.y); ctx.stroke();
      }

      if (isElectVisible) {
        ctx.strokeStyle = '#eab308'; ctx.fillStyle = '#eab308';
        const node1 = worldToScreen(-400, 200);
        ctx.beginPath(); ctx.arc(node1.x, node1.y, 6 * zoom, 0, Math.PI * 2); ctx.fill();
      }

      if (isAnnVisible) {
        ctx.fillStyle = '#10b981'; ctx.font = `${Math.max(10, Math.round(13 * zoom))}px monospace`; ctx.textAlign = 'center';
        const sText = worldToScreen(0, 950);
        ctx.fillText(`SURVEY & SITE BOUNDARY MAP: ${fileName.toUpperCase()}`, sText.x, sText.y);
        drawStampBlock('GEOSPATIAL & TOPOGRAPHY', 'Site Survey & Elevation Map');
      }

      if (isDimVisible) {
        ctx.strokeStyle = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.font = `${Math.max(9, Math.round(11 * zoom))}px monospace`;
        const bLeft = worldToScreen(-1200, -950); const bRight = worldToScreen(1200, -950);
        ctx.beginPath(); ctx.moveTo(bLeft.x, bLeft.y); ctx.lineTo(bRight.x, bRight.y); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillText('LOT BOUNDARY = 240.0 m', (bLeft.x + bRight.x)/2, bLeft.y - 8 * zoom);
      }
    }

    // 3. Draw Saved Measurements
    ctx.lineWidth = 1.5 * zoom;
    ctx.strokeStyle = '#ec4899';
    ctx.fillStyle = '#ec4899';
    ctx.font = `${Math.max(10, Math.round(12 * zoom))}px monospace`;
    ctx.textAlign = 'center';

    savedMeasurements.forEach(meas => {
      const sp = worldToScreen(meas.p1.x, meas.p1.y);
      const ep = worldToScreen(meas.p2.x, meas.p2.y);

      // Line
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(ep.x, ep.y);
      ctx.stroke();

      // Start/End nodes
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4 * zoom, 0, Math.PI * 2);
      ctx.arc(ep.x, ep.y, 4 * zoom, 0, Math.PI * 2);
      ctx.fill();

      // Text label offset
      const textX = (sp.x + ep.x) / 2;
      const textY = (sp.y + ep.y) / 2 - 10 * zoom;
      ctx.fillText(`d = ${meas.distance}`, textX, textY);
    });

    // 4. Draw Temp Measurement Line (if active)
    if (measureMode && measureStart && tempMeasureEnd) {
      const sp = worldToScreen(measureStart.x, measureStart.y);
      const ep = worldToScreen(tempMeasureEnd.x, tempMeasureEnd.y);

      ctx.strokeStyle = '#eab308';
      ctx.fillStyle = '#eab308';
      ctx.setLineDash([4 * zoom, 4 * zoom]);
      ctx.lineWidth = 1.5 * zoom;

      // Line
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(ep.x, ep.y);
      ctx.stroke();
      ctx.setLineDash([]); // reset

      // Nodes
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4 * zoom, 0, Math.PI * 2);
      ctx.arc(ep.x, ep.y, 4 * zoom, 0, Math.PI * 2);
      ctx.fill();

      // Temp value
      const dx = tempMeasureEnd.x - measureStart.x;
      const dy = tempMeasureEnd.y - measureStart.y;
      const distMM = Math.sqrt(dx * dx + dy * dy);
      
      let distanceStr = '';
      if (fileName.toLowerCase().includes('imperial')) {
        const feet = (distMM / 304.8).toFixed(1);
        distanceStr = `${feet}'`;
      } else {
        const meters = (distMM / 1000).toFixed(2);
        distanceStr = `${meters} m`;
      }

      ctx.fillText(distanceStr, (sp.x + ep.x) / 2, (sp.y + ep.y) / 2 - 10 * zoom);
    }
  };

  return (
    <div className="cad-preview-wrapper" ref={containerRef}>
      {/* CAD Control Toolbar */}
      <div className="cad-toolbar">
        <div className="cad-tools-left">
          <span className="cad-file-badge">CAD VIEW</span>
          <span className="text-xs font-semibold" style={{ color: '#8b949e', marginLeft: '0.25rem' }}>
            {fileName}
          </span>
        </div>
        
        <div className="cad-tools-right">
          <button 
            className="cad-btn" 
            onClick={() => setZoom(z => Math.min(z * 1.2, 10))} 
            title="Zoom In"
          >
            <ZoomIn size={14} />
          </button>
          <button 
            className="cad-btn" 
            onClick={() => setZoom(z => Math.max(z / 1.2, 0.2))} 
            title="Zoom Out"
          >
            <ZoomOut size={14} />
          </button>
          <button 
            className="cad-btn" 
            onClick={resetViewport} 
            title="Recenter"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
          <button 
            className={`cad-btn ${measureMode ? 'active' : ''}`}
            onClick={() => {
              setMeasureMode(!measureMode);
              setMeasureStart(null);
              setTempMeasureEnd(null);
            }}
            title="Measure Tool"
          >
            <Ruler size={14} />
            <span>{measureMode ? 'Cancel Measure' : 'Measure'}</span>
          </button>
          <a 
            href={url}
            download={fileName}
            className="cad-btn"
            title="Download CAD File"
            style={{ textDecoration: 'none' }}
          >
            <Download size={14} />
            <span>Download</span>
          </a>
        </div>
      </div>

      <div className="cad-body">
        {/* CAD Canvas Viewer */}
        <div className="cad-canvas-wrapper">
          {measureMode && (
            <div className="cad-instruction-overlay">
              {!measureStart ? 'Click to select first point' : 'Click to select endpoint'}
            </div>
          )}
          
          <canvas
            ref={canvasRef}
            className="cad-canvas"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
          />
          
          {/* Real-time coordinates readout */}
          <div className="cad-coords-overlay">
            <span className="coords-label">X: </span>{(cadCoords.x / 10).toFixed(2)} mm | <span className="coords-label">Y: </span>{(cadCoords.y / 10).toFixed(2)} mm
          </div>
        </div>

        {/* Sidebar CAD Layers Controller */}
        <div className="cad-layers-drawer">
          <div className="layers-header">CAD Layers</div>
          <div className="layers-list">
            {layers.map(layer => (
              <div key={layer.id} className="layer-item">
                <div className="layer-info">
                  <span className="layer-color-dot" style={{ backgroundColor: layer.color }} />
                  <span>{layer.name}</span>
                </div>
                <button 
                  className={`layer-toggle-btn ${layer.visible ? 'active' : ''}`}
                  onClick={() => toggleLayer(layer.id)}
                  title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                >
                  {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CadPreview;
