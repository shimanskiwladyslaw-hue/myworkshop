import { useEffect, useRef, useState } from 'react';
import Konva from 'konva';
import {
  Stage,
  Layer,
  Rect,
  Text,
  Group,
  Line,
  Transformer,
  Image as KonvaImage,
  Circle,
} from 'react-konva';
import { Camera, ImagePlus, MapPin, Plus, RotateCcw, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { FloorPlanData, LocationNode, LocationType } from '../types/inventory';
import { fileToCompressedDataUrl } from '../utils/storage';

interface FloorPlanEditorProps {
  space: LocationNode;
  childLocations: LocationNode[];
  highlightedLocationId?: string;
  onSavePlan: (spaceId: string, plan: FloorPlanData) => void;
  onSelectLocation: (locId: string) => void;
  onQuickCreateLocation?: (draft: { name: string; type: LocationType; parentId: string }) => LocationNode;
}

const VIRTUAL_W = 800;
const VIRTUAL_H = 500;
const GRID = 20;

const snap = (v: number) => Math.round(v / GRID) * GRID;
const pctToX = (p: number) => (p / 100) * VIRTUAL_W;
const pctToY = (p: number) => (p / 100) * VIRTUAL_H;
const xToPct = (x: number) => Math.max(0, Math.min(100, Number(((x / VIRTUAL_W) * 100).toFixed(2))));
const yToPct = (y: number) => Math.max(0, Math.min(100, Number(((y / VIRTUAL_H) * 100).toFixed(2))));

export function FloorPlanEditor({
  space,
  childLocations,
  highlightedLocationId,
  onSavePlan,
  onSelectLocation,
  onQuickCreateLocation,
}: FloorPlanEditorProps) {
  const plan: FloorPlanData = space.floorPlan ?? { rooms: [], markers: [] };
  const containerRef = useRef<HTMLDivElement>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const roomRefs = useRef<Map<string, Konva.Group>>(new Map());

  const [stageWidth, setStageWidth] = useState(640);
  const [zoom, setZoom] = useState(1);
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<{ kind: 'room' | 'marker'; id: string } | null>(null);
  const [newRoomName, setNewRoomName] = useState('');
  const [newObjName, setNewObjName] = useState('');
  const [newObjType, setNewObjType] = useState<LocationType>('rack');
  const [selectedLocToPlace, setSelectedLocToPlace] = useState(childLocations[0]?.id ?? '');
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setStageWidth(Math.max(280, el.clientWidth));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!plan.backgroundUrl) {
      setBgImg(null);
      return;
    }
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setBgImg(img);
    img.src = plan.backgroundUrl;
  }, [plan.backgroundUrl]);

  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    if (selected?.kind === 'room') {
      const node = roomRefs.current.get(selected.id);
      tr.nodes(node ? [node] : []);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selected, plan.rooms]);

  const baseScale = stageWidth / VIRTUAL_W;
  const effectiveScale = baseScale * zoom;
  const stageHeight = Math.round((VIRTUAL_H / VIRTUAL_W) * stageWidth);

  const commitPlan = (next: FloorPlanData) => {
    onSavePlan(space.id, next);
  };

  const addRoom = () => {
    const name = newRoomName.trim() || `Комната ${plan.rooms.length + 1}`;
    const id = `room-${Date.now()}`;
    commitPlan({
      ...plan,
      rooms: [
        ...plan.rooms,
        {
          id,
          name,
          x: xToPct(snap(80 + ((plan.rooms.length * 40) % 240))),
          y: yToPct(snap(60 + ((plan.rooms.length * 40) % 160))),
          w: xToPct(220),
          h: yToPct(140),
          rotation: 0,
        },
      ],
    });
    setNewRoomName('');
    setSelected({ kind: 'room', id });
  };

  const addMarker = () => {
    const locId = selectedLocToPlace || childLocations[0]?.id;
    if (!locId) return;
    if (plan.markers.some((m) => m.locationId === locId)) {
      setSelected({ kind: 'marker', id: locId });
      return;
    }
    commitPlan({
      ...plan,
      markers: [...plan.markers, { locationId: locId, x: 50, y: 50 }],
    });
    setSelected({ kind: 'marker', id: locId });
  };

  const quickCreateAndPlace = () => {
    if (!onQuickCreateLocation) return;
    const typeLabels: Partial<Record<LocationType, string>> = {
      rack: 'Стеллаж',
      wardrobe: 'Шкаф',
      workbench: 'Верстак',
      shelf: 'Полка',
      box: 'Коробка',
      organizer: 'Органайзер',
      cell: 'Ячейка',
    };
    const fallbackName = `${typeLabels[newObjType] ?? 'Место'} ${childLocations.length + 1}`;
    const created = onQuickCreateLocation({
      name: newObjName.trim() || fallbackName,
      type: newObjType,
      parentId: space.id,
    });
    commitPlan({
      ...plan,
      markers: [
        ...plan.markers,
        {
          locationId: created.id,
          x: xToPct(snap(200 + ((plan.markers.length * 40) % 400))),
          y: yToPct(snap(160 + ((plan.markers.length * 40) % 200))),
        },
      ],
    });
    setNewObjName('');
    setSelected({ kind: 'marker', id: created.id });
  };

  const deleteSelected = () => {
    if (!selected) return;
    if (selected.kind === 'room') {
      commitPlan({ ...plan, rooms: plan.rooms.filter((r) => r.id !== selected.id) });
    } else {
      commitPlan({ ...plan, markers: plan.markers.filter((m) => m.locationId !== selected.id) });
    }
    setSelected(null);
  };

  const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToCompressedDataUrl(file, 1024);
    commitPlan({ ...plan, backgroundUrl: url });
  };

  const gridLines: JSX.Element[] = [];
  if (!bgImg) {
    for (let x = 0; x <= VIRTUAL_W; x += GRID) {
      gridLines.push(
        <Line key={`v-${x}`} points={[x, 0, x, VIRTUAL_H]} stroke="#e1e8fd" strokeWidth={x % 100 === 0 ? 1.2 : 0.6} />
      );
    }
    for (let y = 0; y <= VIRTUAL_H; y += GRID) {
      gridLines.push(
        <Line key={`h-${y}`} points={[0, y, VIRTUAL_W, y]} stroke="#e1e8fd" strokeWidth={y % 100 === 0 ? 1.2 : 0.6} />
      );
    }
  }

  return (
    <div className="space-y-3">
      {/* Панель управления (удобна на мобилке и ПК) */}
      <div className="space-y-2">
        {/* 1. Добавить комнату / зону */}
        <div className="flex items-center gap-1.5">
          <input
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="Комната / зона (напр. Спальня)"
            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-xs bg-white"
          />
          <button
            type="button"
            onClick={addRoom}
            className="h-8 px-2.5 rounded-lg bg-[#141b2b] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Комната
          </button>
        </div>

        {/* 2. Создать стеллаж / шкаф / коробку прямо на схему */}
        {onQuickCreateLocation && (
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 p-2 rounded-xl bg-[#f1f3ff] border border-[#c7c4d8]">
            <select
              value={newObjType}
              onChange={(e) => setNewObjType(e.target.value as LocationType)}
              className="h-8 px-2 rounded-lg border border-[#e5e7eb] text-xs bg-white shrink-0"
            >
              <option value="rack">Стеллаж</option>
              <option value="wardrobe">Шкаф</option>
              <option value="workbench">Верстак</option>
              <option value="shelf">Полка</option>
              <option value="box">Коробка</option>
              <option value="organizer">Органайзер</option>
              <option value="cell">Ячейка</option>
            </select>
            <input
              value={newObjName}
              onChange={(e) => setNewObjName(e.target.value)}
              placeholder="Название (напр. Стеллаж 1)"
              className="flex-1 min-w-[120px] h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-xs bg-white"
            />
            <button
              type="button"
              onClick={quickCreateAndPlace}
              className="h-8 px-2.5 rounded-lg bg-[#4f46e5] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <MapPin className="w-3.5 h-3.5" /> + На схему
            </button>
          </div>
        )}

        {/* 3. Или вынести на схему уже существующее место */}
        {childLocations.length > 0 && (
          <div className="flex items-center gap-1.5">
            <select
              value={selectedLocToPlace || childLocations[0]?.id || ''}
              onChange={(e) => setSelectedLocToPlace(e.target.value)}
              className="flex-1 min-w-0 h-8 px-2 rounded-lg border border-[#e5e7eb] text-xs bg-white"
            >
              {childLocations.map((l) => (
                <option key={l.id} value={l.id}>
                  Существующее: {l.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addMarker}
              className="h-8 px-2.5 rounded-lg border border-[#4f46e5] text-[#3525cd] bg-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <MapPin className="w-3.5 h-3.5" /> На план
            </button>
          </div>
        )}

        {/* 4. Фото чертежа */}
        <div className="flex items-center gap-1.5">
          <label className="h-8 px-2 rounded-lg border border-[#4f46e5] bg-[#eef2ff] text-[#3525cd] text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
            <Camera className="w-3.5 h-3.5" />
            <span>Снять</span>
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleUploadBg} />
          </label>
          <label className="h-8 px-2 rounded-lg border border-[#e5e7eb] bg-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
            <ImagePlus className="w-3.5 h-3.5 text-[#6b7280]" />
            <span>Чертёж</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleUploadBg} />
          </label>
          {plan.backgroundUrl && (
            <button
              type="button"
              onClick={() => commitPlan({ ...plan, backgroundUrl: undefined })}
              className="h-8 px-2 rounded-lg text-xs text-[#be123c] hover:bg-[#fff1f2] cursor-pointer"
              title="Убрать фото подложки"
            >
              Без фото
            </button>
          )}
        </div>
      </div>

      {/* Инструменты масштабирования и удаления */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
            className="h-7 w-7 rounded-md border border-[#e5e7eb] bg-white flex items-center justify-center cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 text-[11px] font-mono text-[#464555]">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
            className="h-7 w-7 rounded-md border border-[#e5e7eb] bg-white flex items-center justify-center cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setStagePos({ x: 0, y: 0 });
            }}
            className="h-7 px-2 rounded-md border border-[#e5e7eb] bg-white inline-flex items-center gap-1 text-[11px] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Сброс
          </button>
        </div>

        {selected && (
          <button
            type="button"
            onClick={deleteSelected}
            className="h-7 px-2.5 rounded-md bg-[#fff1f2] text-[#be123c] hover:bg-[#ffe4e6] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Удалить выбранное
          </button>
        )}
      </div>

      {/* Konva 2D Canvas */}
      <div
        ref={containerRef}
        className="w-full rounded-xl border border-[#c7c4d8] overflow-hidden bg-[#f9f9ff] touch-none"
      >
        <Stage
          width={stageWidth}
          height={stageHeight}
          scaleX={effectiveScale}
          scaleY={effectiveScale}
          x={stagePos.x}
          y={stagePos.y}
          draggable
          onDragEnd={(e) => {
            if (e.target === e.target.getStage()) {
              setStagePos({ x: e.target.x(), y: e.target.y() });
            }
          }}
          onMouseDown={(e) => {
            if (e.target === e.target.getStage()) setSelected(null);
          }}
          onTouchStart={(e) => {
            if (e.target === e.target.getStage()) setSelected(null);
          }}
        >
          {/* Подложка: сетка или фото чертежа */}
          <Layer listening={false}>
            <Rect x={0} y={0} width={VIRTUAL_W} height={VIRTUAL_H} fill="#f9f9ff" />
            {bgImg ? (
              <KonvaImage image={bgImg} x={0} y={0} width={VIRTUAL_W} height={VIRTUAL_H} opacity={0.9} />
            ) : (
              gridLines
            )}
          </Layer>

          {/* Комнаты / зоны с изменением размера и поворотом (Transformer) */}
          <Layer>
            {plan.rooms.map((room) => {
              const rx = pctToX(room.x);
              const ry = pctToY(room.y);
              const rw = Math.max(60, pctToX(room.w));
              const rh = Math.max(50, pctToY(room.h));
              const isSelected = selected?.kind === 'room' && selected.id === room.id;

              return (
                <Group
                  key={room.id}
                  ref={(node) => {
                    if (node) roomRefs.current.set(room.id, node);
                    else roomRefs.current.delete(room.id);
                  }}
                  x={rx}
                  y={ry}
                  rotation={room.rotation ?? 0}
                  draggable
                  onClick={(e) => {
                    e.cancelBubble = true;
                    setSelected({ kind: 'room', id: room.id });
                  }}
                  onTap={(e) => {
                    e.cancelBubble = true;
                    setSelected({ kind: 'room', id: room.id });
                  }}
                  onDragEnd={(e) => {
                    const nx = snap(e.target.x());
                    const ny = snap(e.target.y());
                    e.target.position({ x: nx, y: ny });
                    commitPlan({
                      ...plan,
                      rooms: plan.rooms.map((r) =>
                        r.id === room.id ? { ...r, x: xToPct(nx), y: yToPct(ny) } : r
                      ),
                    });
                  }}
                  onTransformEnd={(e) => {
                    const node = e.target;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    const nextW = Math.max(60, snap(rw * scaleX));
                    const nextH = Math.max(50, snap(rh * scaleY));
                    commitPlan({
                      ...plan,
                      rooms: plan.rooms.map((r) =>
                        r.id === room.id
                          ? {
                              ...r,
                              x: xToPct(snap(node.x())),
                              y: yToPct(snap(node.y())),
                              w: xToPct(nextW),
                              h: yToPct(nextH),
                              rotation: Math.round(node.rotation()),
                            }
                          : r
                      ),
                    });
                  }}
                >
                  <Rect
                    width={rw}
                    height={rh}
                    fill={isSelected ? 'rgba(79,70,229,0.16)' : 'rgba(238,242,255,0.72)'}
                    stroke={isSelected ? '#3525cd' : '#4f46e5'}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    cornerRadius={8}
                  />
                  <Text
                    text={room.name}
                    x={10}
                    y={10}
                    width={rw - 20}
                    fontSize={14}
                    fontStyle="bold"
                    fontFamily="Inter, sans-serif"
                    fill="#3525cd"
                  />
                </Group>
              );
            })}

            <Transformer
              ref={trRef}
              rotateEnabled
              borderStroke="#3525cd"
              anchorStroke="#3525cd"
              anchorFill="#ffffff"
              anchorSize={10}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 60 || newBox.height < 50) return oldBox;
                return newBox;
              }}
            />
          </Layer>

          {/* Маркеры шкафов / стеллажей / коробок */}
          <Layer>
            {plan.markers.map((marker) => {
              const loc = childLocations.find((l) => l.id === marker.locationId);
              if (!loc) return null;
              const isHighlighted = highlightedLocationId === loc.id;
              const isSel = selected?.kind === 'marker' && selected.id === loc.id;
              const mx = pctToX(marker.x);
              const my = pctToY(marker.y);

              return (
                <Group
                  key={marker.locationId}
                  x={mx}
                  y={my}
                  draggable
                  onClick={(e) => {
                    e.cancelBubble = true;
                    setSelected({ kind: 'marker', id: loc.id });
                    onSelectLocation(loc.id);
                  }}
                  onTap={(e) => {
                    e.cancelBubble = true;
                    setSelected({ kind: 'marker', id: loc.id });
                    onSelectLocation(loc.id);
                  }}
                  onDragEnd={(e) => {
                    const nx = snap(e.target.x());
                    const ny = snap(e.target.y());
                    e.target.position({ x: nx, y: ny });
                    commitPlan({
                      ...plan,
                      markers: plan.markers.map((m) =>
                        m.locationId === marker.locationId ? { ...m, x: xToPct(nx), y: yToPct(ny) } : m
                      ),
                    });
                  }}
                >
                  <Circle
                    radius={isHighlighted ? 14 : 11}
                    fill={isHighlighted ? '#10b981' : isSel ? '#3525cd' : '#4f46e5'}
                    stroke="#ffffff"
                    strokeWidth={2.5}
                    shadowBlur={6}
                    shadowColor="rgba(20,27,43,0.25)"
                  />
                  <Text
                    text={loc.name}
                    x={-60}
                    y={16}
                    width={120}
                    align="center"
                    fontSize={12}
                    fontStyle="bold"
                    fontFamily="Inter, sans-serif"
                    fill="#141b2b"
                  />
                </Group>
              );
            })}
          </Layer>
        </Stage>
      </div>

      <p className="text-[11px] text-[#6b7280]">
        Совет: нажмите на комнату, чтобы изменить её размер или повернуть. Изменения сохраняются автоматически при отпускании.
      </p>
    </div>
  );
}
