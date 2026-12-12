import { useState } from 'react';
import { Lock, Mail, User, Wrench } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthScreenProps {
  pendingJoinCode?: string;
  onDemoMode: () => void;
}

export function AuthScreen({ pendingJoinCode, onDemoMode }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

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
    <div className="min-h-screen bg-[#f9f9ff] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#e5e7eb] shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#4f46e5] text-white flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#141b2b]">MyWorkshop</h1>
            <p className="text-xs text-[#6b7280]">Семейный учёт инструментов и мест хранения</p>
          </div>
        </div>

        {pendingJoinCode && (
          <div className="p-3 rounded-xl bg-[#eef2ff] border border-[#c3c0ff] text-xs text-[#3525cd]">
            Вас пригласили в общую мастерскую по коду <b>{pendingJoinCode}</b>. Войдите или создайте аккаунт, чтобы подключиться.
          </div>
        )}

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f1f3ff]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`h-8 rounded-lg text-xs font-medium cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#141b2b] shadow-xs' : 'text-[#464555]'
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
            className={`h-8 rounded-lg text-xs font-medium cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#141b2b] shadow-xs' : 'text-[#464555]'
            }`}
          >
            Регистрация
          </button>
        </div>

        {error && <div className="p-2.5 rounded-lg bg-[#fff1f2] text-[#be123c] text-xs">{error}</div>}
        {info && <div className="p-2.5 rounded-lg bg-[#ecfdf5] text-[#047857] text-xs">{info}</div>}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="text-xs font-medium text-[#464555]">Ваше имя (для журнала операций)</label>
              <div className="relative mt-1">
                <User className="w-4 h-4 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Например, Алексей или Папа"
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#e5e7eb] text-sm focus:outline-none focus:border-[#4f46e5]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-[#464555]">Email</label>
            <div className="relative mt-1">
              <Mail className="w-4 h-4 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#e5e7eb] text-sm focus:outline-none focus:border-[#4f46e5]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Пароль</label>
            <div className="relative mt-1">
              <Lock className="w-4 h-4 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 6 символов"
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#e5e7eb] text-sm focus:outline-none focus:border-[#4f46e5]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-lg bg-[#4f46e5] hover:bg-[#3525cd] disabled:opacity-50 text-white text-sm font-medium cursor-pointer"
          >
            {loading ? 'Подождите...' : mode === 'login' ? 'Войти в мастерскую' : 'Создать аккаунт'}
          </button>
        </form>

        <div className="pt-2 border-t border-[#e5e7eb] text-center">
          <button
            type="button"
            onClick={onDemoMode}
            className="text-xs text-[#6b7280] hover:text-[#4f46e5] cursor-pointer"
          >
            Открыть локальный демо-режим без регистрации →
          </button>
        </div>
      </div>
    </div>
  );
}
