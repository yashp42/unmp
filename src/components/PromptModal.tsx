import React, { useState, useEffect } from 'react';
import { X, Check, HelpCircle, AlertTriangle } from 'lucide-react';

interface PromptModalProps {
  isOpen: boolean;
  title: string;
  message?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'prompt' | 'confirm';
  isDangerous?: boolean;
  onConfirm: (val: string) => void;
  onClose: () => void;
}

export const PromptModal: React.FC<PromptModalProps> = ({
  isOpen,
  title,
  message,
  defaultValue = '',
  placeholder = '',
  confirmText = 'Save',
  cancelText = 'Cancel',
  type = 'prompt',
  isDangerous = false,
  onConfirm,
  onClose
}) => {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(value);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <div className="bg-[#fffdf6] border-2 border-black brutal-shadow max-w-md w-full p-6 relative animate-in fade-in-0 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 bg-white hover:bg-neutral-200 border-2 border-black transition-colors"
          title="Close Modal"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#111111] mb-1">
          {isDangerous ? (
            <AlertTriangle size={16} className="text-[#ff1493]" />
          ) : (
            <HelpCircle size={16} className="text-[#0055ff]" />
          )}
          <span>System Action Dialog</span>
        </div>

        <h3 className="font-display font-black text-xl text-[#111111] leading-snug">
          {title}
        </h3>

        {message && (
          <p className="font-editorial italic text-sm text-[var(--ink-soft)] mt-1.5 leading-relaxed">
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 font-mono text-xs">
          {type === 'prompt' && (
            <div>
              <input
                type="text"
                required
                autoFocus
                placeholder={placeholder}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full p-2.5 border-2 border-black bg-white focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-black bg-white font-bold hover:bg-neutral-100"
            >
              {cancelText}
            </button>

            <button
              type="submit"
              className={`brutal-btn ${isDangerous ? 'accent' : 'acid'} px-5 py-2 font-bold flex items-center gap-1.5`}
            >
              <Check size={14} />
              <span>{confirmText}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
