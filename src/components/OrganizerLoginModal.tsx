import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import { verifyAndUnlockOrganizer } from '../services/organizerAuth';

interface OrganizerLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  notice?: string | null;
}

export const OrganizerLoginModal: React.FC<OrganizerLoginModalProps> = ({
  isOpen,
  onClose,
  onUnlocked,
  notice = null,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSubmitting(true);

    const res = await verifyAndUnlockOrganizer(pin);
    if (res.ok) {
      setPin('');
      setSubmitting(false);
      onUnlocked();
      onClose();
      return;
    }

    setError(res.error || 'PIN incorreto. Acesso restrito aos organizadores.');
    setTimeout(() => {
      setSubmitting(false);
    }, 350);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="organizer-login-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl animate-slideUp"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 id="organizer-login-title" className="text-base font-black text-white">
                Área do Organizador
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Acesso exclusivo para os organizadores da pelada (sorteio, elenco, juiz e regras).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar login do organizador"
            className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {notice && (
          <div className="p-3 bg-amber-500/15 border border-amber-500/40 rounded-xl flex items-start gap-2 text-xs text-amber-200 font-semibold">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-500/15 border border-red-500/40 rounded-xl flex items-start gap-2 text-xs text-red-200 font-semibold">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="organizer-pin-input" className="block text-xs font-bold text-slate-300 mb-1.5">
            PIN Compartilhado dos Organizadores
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="organizer-pin-input"
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              autoFocus
              required
              autoComplete="one-time-code"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Digite o PIN..."
              className="w-full pl-10 pr-11 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-sm tracking-widest focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPin((prev) => !prev)}
              aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
            >
              {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 font-bold text-xs transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting || !pin.trim()}
            className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
          >
            {submitting ? 'Verificando PIN...' : 'Entrar como Organizador'}
          </button>
        </div>
      </form>
    </div>
  );
};
