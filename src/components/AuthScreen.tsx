import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, MapPin, QrCode, ShieldCheck, User, Wrench } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthScreenProps {
  pendingJoinCode?: string;
  onDemoMode: () => void;
}

export function AuthScreen({ pendingJoinCode, onDemoMode }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleResetPassword = async () => {
    if (!supabase) return;
    if (!email.trim()) {
      setError('Введите email выше, чтобы получить ссылку для сброса пароля.');
      return;
    }
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const redirectUrl = window.location.href.startsWith('https://')
        ? `${window.location.origin}${window.location.pathname}`
        : window.location.origin;
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectUrl,
      });
      if (err) throw err;
      setInfo('Письмо для сброса пароля отправлено на указанный email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить письмо');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      } else {
        const name = fullName.trim() || email.split('@')[0];
        const redirectUrl = window.location.href.startsWith('https://')
          ? `${window.location.origin}${window.location.pathname}`
          : 'https://shimanskiwladyslaw-hue.github.io/myworkshop/';
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: { full_name: name },
          },
        });
        if (err) throw err;
        if (data.user && !data.session) {
          setInfo('Аккаунт создан! Подтвердите email по ссылке из письма, затем войдите.');
          setMode('login');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка авторизации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] grid grid-cols-1 lg:grid-cols-12">
      {/* Левая колонка: Форма */}
      <div className="lg:col-span-5 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md rounded-xl bg-white border border-[#e1e8fd] shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#3525cd] text-white flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[#191c1e]">MyWorkshop</h1>
              <p className="text-xs text-[#464555]">Семейный учёт инструментов и мест хранения</p>
            </div>
          </div>

          {pendingJoinCode && (
            <div className="p-3 rounded-lg bg-[#e2dfff]/50 border border-[#c3c0ff] text-xs text-[#3525cd]">
              Вас пригласили в общую мастерскую по коду <b className="font-mono">{pendingJoinCode}</b>. Войдите или создайте аккаунт, чтобы подключиться.
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#f2f3f6] border border-[#e1e8fd]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`h-8 rounded-md text-xs font-medium transition-all cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#191c1e] shadow-xs font-semibold' : 'text-[#464555]'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`h-8 rounded-md text-xs font-medium transition-all cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#191c1e] shadow-xs font-semibold' : 'text-[#464555]'
              }`}
            >
              Регистрация
            </button>
          </div>

          {error && <div className="p-2.5 rounded-lg bg-[#ffdad6] text-[#93000a] text-xs">{error}</div>}
          {info && <div className="p-2.5 rounded-lg bg-[#ecfdf5] text-[#047857] text-xs">{info}</div>}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="text-xs font-medium text-[#464555]">Ваше имя (для журнала операций)</label>
                <div className="relative mt-1">
                  <User className="w-4 h-4 text-[#777587] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Например, Алексей или Папа"
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#e1e8fd] text-sm focus:outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-[#464555]">Email</label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-[#777587] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#e1e8fd] text-sm focus:outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#464555]">Пароль</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => void handleResetPassword()}
                    className="text-[11px] font-medium text-[#3525cd] hover:underline cursor-pointer"
                  >
                    Забыли пароль?
                  </button>
                )}
              </div>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-[#777587] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  minLength={6}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Минимум 6 символов"
                  className="w-full h-9 pl-9 pr-9 rounded-lg border border-[#e1e8fd] text-sm focus:outline-none focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777587] hover:text-[#191c1e] cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-lg bg-[#3525cd] hover:bg-[#1e00a9] disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {loading ? 'Подождите...' : mode === 'login' ? 'Войти в мастерскую' : 'Создать аккаунт'}
            </button>
          </form>

          <div className="pt-3 border-t border-[#e1e8fd] text-center">
            <button
              type="button"
              onClick={onDemoMode}
              className="text-xs font-medium text-[#464555] hover:text-[#3525cd] cursor-pointer"
            >
              Открыть локальный демо-режим без регистрации →
            </button>
          </div>
        </div>
      </div>

      {/* Правая колонка: Витрина возможностей (Desktop) */}
      <div className="hidden lg:flex lg:col-span-7 bg-[#eef2ff] border-l border-[#e1e8fd] items-center justify-center p-12 relative overflow-hidden">
        <div className="max-w-lg w-full space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#e1e8fd] text-[11px] font-semibold text-[#3525cd]">
              <ShieldCheck className="w-3.5 h-3.5" /> Порядок в гараже, доме и на даче
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-[#191c1e]">
              Каждый инструмент, болт и коробка на своём месте
            </h2>
            <p className="text-sm text-[#464555]">
              Иерархия хранения «Матрёшка», печать QR-этикеток 58×40 мм, учёт выдачи на руки и общий семейный доступ.
            </p>
          </div>

          <div className="rounded-xl bg-white border border-[#e1e8fd] shadow-[0_4px_12px_rgba(15,23,42,0.06)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#464555]">
                <MapPin className="w-4 h-4 text-[#3525cd]" />
                <span>Гараж › Стеллаж 1 › Коробка 04</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-[#f2f3f6] text-[11px] font-mono text-[#3525cd]">
                LOC-GAR-04
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#e1e8fd]">
              <div>
                <div className="text-sm font-semibold text-[#191c1e]">Перфоратор Makita HR2470</div>
                <div className="text-xs font-mono text-[#777587] mt-0.5">MAK-HR2470 · Электроинструмент</div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#e2dfff] text-[#0f0069] text-xs font-semibold tabular-nums">
                2 шт
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#464555] bg-[#f8f9fc] rounded-lg px-3 py-2 border border-[#e1e8fd]">
              <span className="flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#3525cd]" />
                Сканируйте QR на коробке для быстрого списания
              </span>
              <span className="font-semibold text-[#3525cd]">±1 в 1 клик</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
