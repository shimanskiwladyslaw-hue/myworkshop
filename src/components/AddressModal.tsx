import { useState } from 'react';
import { Copy, Link2, MapPinPlus, UserPlus, Users, X } from 'lucide-react';
import { Address, AddressMember } from '../types/inventory';

interface AddressModalProps {
  open: boolean;
  addresses: Address[];
  activeAddress: Address | null;
  members: AddressMember[];
  onClose: () => void;
  onSelectAddress: (id: string) => void;
  onCreateAddress: (name: string, note: string) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AddressModal({
  open,
  addresses,
  activeAddress,
  members,
  onClose,
  onSelectAddress,
  onCreateAddress,
  onJoinByCode,
  onNotify,
}: AddressModalProps) {
  const [newName, setNewName] = useState('');
  const [newNote, setNewNote] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const inviteLink = activeAddress
    ? `${window.location.origin}${window.location.pathname}?join=${activeAddress.inviteCode}`
    : '';

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    onNotify(`${label} скопирован`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white border border-[#e1e8fd] p-5 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#141b2b]">Адреса и члены семьи</h2>
          <button type="button" onClick={onClose} className="text-[#777587] hover:text-[#141b2b] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Список адресов аккаунта */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#777587]">
            Ваши адреса ({addresses.length})
          </div>
          {addresses.length === 0 ? (
            <div className="p-3 rounded-xl bg-[#f9f9ff] text-xs text-[#777587]">
              Пока нет ни одного адреса — создайте первый ниже или подключитесь по коду семьи.
            </div>
          ) : (
            <div className="space-y-1.5">
              {addresses.map((addr) => {
                const active = addr.id === activeAddress?.id;
                return (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      onSelectAddress(addr.id);
                      onClose();
                    }}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-[#e9edff] border-[#4f46e5] text-[#3525cd]'
                        : 'bg-white border-[#e1e8fd] hover:border-[#4f46e5]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">{addr.name}</div>
                      {addr.streetNote && <div className="text-xs opacity-80">{addr.streetNote}</div>}
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#e1e8fd]">
                      {addr.inviteCode}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Пригласить члена семьи в текущий адрес */}
        {activeAddress && (
          <div className="p-3.5 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] space-y-2.5">
            <div className="text-xs font-semibold text-[#141b2b] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#4f46e5]" />
              <span>Доступ к адресу «{activeAddress.name}»</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-9 px-3 rounded-lg bg-white border border-[#e1e8fd] flex items-center justify-between text-xs">
                <span className="text-[#777587]">Код приглашения:</span>
                <b className="font-mono text-sm text-[#3525cd]">{activeAddress.inviteCode}</b>
              </div>
              <button
                type="button"
                onClick={() => copyText(activeAddress.inviteCode, 'Код')}
                className="h-9 px-3 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f1f3ff] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Код
              </button>
              <button
                type="button"
                onClick={() => copyText(inviteLink, 'Ссылка-приглашение')}
                className="h-9 px-3 rounded-lg bg-[#3525cd] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" /> Ссылка
              </button>
            </div>

            {members.length > 0 && (
              <div className="pt-1 space-y-1">
                <div className="text-[11px] text-[#777587]">Участники ({members.length}):</div>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => (
                    <span
                      key={m.userId}
                      className="px-2.5 py-1 rounded-full bg-white border border-[#e1e8fd] text-xs text-[#141b2b]"
                    >
                      {m.fullName} {m.role === 'owner' ? '· Владелец' : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Добавить новый адрес */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newName.trim() || busy) return;
            setBusy(true);
            try {
              await onCreateAddress(newName.trim(), newNote.trim());
              setNewName('');
              setNewNote('');
            } finally {
              setBusy(false);
            }
          }}
          className="p-3.5 rounded-xl border border-[#e1e8fd] space-y-2.5"
        >
          <div className="text-xs font-semibold text-[#141b2b] flex items-center gap-1.5">
            <MapPinPlus className="w-4 h-4 text-[#4f46e5]" />
            <span>Добавить новый адрес (внутри создадутся Гараж, Дом, Территория)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Название (напр. Дача у отца)"
              className="h-9 px-3 rounded-lg border border-[#e1e8fd] text-xs"
            />
            <input
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Адрес / заметка (необяз.)"
              className="h-9 px-3 rounded-lg border border-[#e1e8fd] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={!newName.trim() || busy}
            className="h-8 px-3.5 rounded-lg bg-[#141b2b] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            + Создать адрес
          </button>
        </form>

        {/* Подключиться по коду семьи */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!joinCode.trim() || busy) return;
            setBusy(true);
            try {
              await onJoinByCode(joinCode.trim());
              setJoinCode('');
            } finally {
              setBusy(false);
            }
          }}
          className="p-3.5 rounded-xl border border-[#e1e8fd] space-y-2"
        >
          <div className="text-xs font-semibold text-[#141b2b] flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-[#4f46e5]" />
            <span>Подключиться к адресу члена семьи по коду</span>
          </div>
          <div className="flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Введите 6-значный код (напр. A7F3C1)"
              className="flex-1 h-9 px-3 rounded-lg border border-[#e1e8fd] text-xs font-mono uppercase"
            />
            <button
              type="submit"
              disabled={!joinCode.trim() || busy}
              className="h-9 px-3.5 rounded-lg bg-[#3525cd] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              Подключиться
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
