import { useRef, useState } from 'react';
import { Camera, ImagePlus, MapPin, Plus, Trash2 } from 'lucide-react';
import { FloorPlanData, LocationNode } from '../types/inventory';
import { fileToCompressedDataUrl } from '../utils/storage';

interface FloorPlanEditorProps {
  space: LocationNode;
  childLocations: LocationNode[];
  highlightedLocationId?: string;
  onSavePlan: (spaceId: string, plan: FloorPlanData) => void;
  onSelectLocation: (locId: string) => void;
}

export function FloorPlanEditor({
  space,
  childLocations,
  highlightedLocationId,
  onSavePlan,
  onSelectLocation,
}: FloorPlanEditorProps) {
  const plan: FloorPlanData = space.floorPlan ?? { rooms: [], markers: [] };
  const boardRef = useRef<HTMLDivElement>(null);

  const [newRoomName, setNewRoomName] = useState('');
  const [selectedLocToPlace, setSelectedLocToPlace] = useState(childLocations[0]?.id ?? '');
  const [dragging, setDragging] = useState<{ kind: 'room' | 'marker'; id: string } | null>(null);

  const updatePlan = (next: FloorPlanData) => {
    onSavePlan(space.id, next);
  };

  const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToCompressedDataUrl(file, 960);
    updatePlan({ ...plan, backgroundUrl: url });
  };

  const addRoom = () => {
    const name = newRoomName.trim() || `Зона ${plan.rooms.length + 1}`;
    updatePlan({
      ...plan,
      rooms: [
        ...plan.rooms,
        {
          id: `room-${Date.now()}`,
          name,
          x: 10 + (plan.rooms.length * 6) % 40,
          y: 12 + (plan.rooms.length * 6) % 35,
          w: 32,
          h: 28,
        },
      ],
    });
    setNewRoomName('');
  };

  const removeRoom = (roomId: string) => {
    updatePlan({ ...plan, rooms: plan.rooms.filter((r) => r.id !== roomId) });
  };

  const addMarker = () => {
    const locId = selectedLocToPlace || childLocations[0]?.id;
    if (!locId) return;
    if (plan.markers.some((m) => m.locationId === locId)) {
      onSelectLocation(locId);
      return;
    }
    updatePlan({
      ...plan,
      markers: [
        ...plan.markers,
        { locationId: locId, x: 50, y: 50 },
      ],
    });
  };

  const removeMarker = (locId: string) => {
    updatePlan({ ...plan, markers: plan.markers.filter((m) => m.locationId !== locId) });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));

    if (dragging.kind === 'room') {
      updatePlan({
        ...plan,
        rooms: plan.rooms.map((r) =>
          r.id === dragging.id ? { ...r, x: Math.round(xPct), y: Math.round(yPct) } : r
        ),
      });
    } else {
      updatePlan({
        ...plan,
        markers: plan.markers.map((m) =>
          m.locationId === dragging.id ? { ...m, x: Math.round(xPct), y: Math.round(yPct) } : m
        ),
      });
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  return (
    <div className="space-y-3">
      {/* Панель управления схемой */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
          <input
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            placeholder="Комната / зона (напр. Спальня)"
            className="flex-1 h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-xs bg-white"
          />
          <button
            type="button"
            onClick={addRoom}
            className="h-8 px-2.5 rounded-lg bg-[#141b2b] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Комната
          </button>
        </div>

        {childLocations.length > 0 && (
          <div className="flex items-center gap-1.5">
            <select
              value={selectedLocToPlace || childLocations[0]?.id || ''}
              onChange={(e) => setSelectedLocToPlace(e.target.value)}
              className="h-8 px-2 rounded-lg border border-[#e5e7eb] text-xs bg-white max-w-[160px]"
            >
              {childLocations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addMarker}
              className="h-8 px-2.5 rounded-lg bg-[#4f46e5] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <MapPin className="w-3.5 h-3.5" /> На план
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <label className="h-8 px-2.5 rounded-lg border border-[#4f46e5] bg-[#eef2ff] text-[#3525cd] text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
            <Camera className="w-3.5 h-3.5" />
            <span>Снять план</span>
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleUploadBg} />
          </label>
          <label className="h-8 px-2.5 rounded-lg border border-[#e5e7eb] bg-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
            <ImagePlus className="w-3.5 h-3.5 text-[#6b7280]" />
            <span>Чертёж</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleUploadBg} />
          </label>
          {plan.backgroundUrl && (
            <button
              type="button"
              onClick={() => updatePlan({ ...plan, backgroundUrl: undefined })}
              className="h-8 px-2 rounded-lg text-xs text-[#be123c] hover:bg-[#fff1f2] cursor-pointer"
              title="Убрать подложку"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Интерактивный холст схемы */}
      <div
        ref={boardRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative w-full h-[340px] sm:h-[400px] rounded-xl border border-[#c7c4d8] overflow-hidden select-none touch-none"
        style={{
          backgroundColor: '#f9f9ff',
          backgroundImage: plan.backgroundUrl
            ? `url(${plan.backgroundUrl})`
            : 'linear-gradient(to right, #e1e8fd 1px, transparent 1px), linear-gradient(to bottom, #e1e8fd 1px, transparent 1px)',
          backgroundSize: plan.backgroundUrl ? 'contain' : '24px 24px',
          backgroundPosition: 'center',
          backgroundRepeat: plan.backgroundUrl ? 'no-repeat' : 'repeat',
        }}
      >
        {/* Комнаты / зоны */}
        {plan.rooms.map((room) => (
          <div
            key={room.id}
            onPointerDown={(e) => {
              e.stopPropagation();
              setDragging({ kind: 'room', id: room.id });
            }}
            style={{
              left: `${room.x}%`,
              top: `${room.y}%`,
              width: `${room.w}%`,
              height: `${room.h}%`,
            }}
            className="absolute rounded-lg border-2 border-[#4f46e5]/60 bg-[#eef2ff]/60 backdrop-blur-[1px] p-1.5 cursor-move flex items-start justify-between"
          >
            <span className="text-[11px] font-semibold text-[#3525cd] bg-white/80 px-1.5 py-0.5 rounded truncate max-w-[85%]">
              {room.name}
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => removeRoom(room.id)}
              className="text-[#be123c] hover:bg-white rounded px-1 text-xs cursor-pointer"
              title="Удалить комнату"
            >
              ×
            </button>
          </div>
        ))}

        {/* Маркеры мест хранения (стеллажи, шкафы, коробки) */}
        {plan.markers.map((marker) => {
          const loc = childLocations.find((l) => l.id === marker.locationId);
          if (!loc) return null;
          const isHighlighted = highlightedLocationId === loc.id;
          return (
            <div
              key={marker.locationId}
              onPointerDown={(e) => {
                e.stopPropagation();
                setDragging({ kind: 'marker', id: marker.locationId });
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectLocation(loc.id);
              }}
              style={{
                left: `${marker.x}%`,
                top: `${marker.y}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-full text-[11px] font-semibold shadow-md border flex items-center gap-1 cursor-grab active:cursor-grabbing ${
                isHighlighted
                  ? 'bg-[#10b981] text-white border-white ring-4 ring-[#10b981]/30 scale-110 z-20'
                  : 'bg-[#4f46e5] text-white border-white z-10'
              }`}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="whitespace-nowrap max-w-[110px] truncate">{loc.name}</span>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  removeMarker(marker.locationId);
                }}
                className="ml-0.5 text-white/80 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>
          );
        })}

        {plan.rooms.length === 0 && plan.markers.length === 0 && !plan.backgroundUrl && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 text-xs text-[#6b7280] pointer-events-none">
            <MapPin className="w-6 h-6 text-[#c3c0ff] mb-2" />
            <div>Добавьте комнаты по сетке или загрузите фото чертежа от руки,</div>
            <div>затем расставьте ваши шкафы, стеллажи и коробки.</div>
          </div>
        )}
      </div>
    </div>
  );
}
