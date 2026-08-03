import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { PromptModal } from './PromptModal';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  isDangerous?: boolean;
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export const ConfirmProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    options: ConfirmOptions;
    resolveFn: ((value: boolean) => void) | null;
  }>({
    isOpen: false,
    options: { title: 'Are you sure?' },
    resolveFn: null
  });

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setModalState({
        isOpen: true,
        options,
        resolveFn: () => resolve
      });
    });
  }, []);

  const handleConfirm = () => {
    if (modalState.resolveFn) {
      modalState.resolveFn(true);
    }
    setModalState((prev) => ({ ...prev, isOpen: false, resolveFn: null }));
  };

  const handleClose = () => {
    if (modalState.resolveFn) {
      modalState.resolveFn(false);
    }
    setModalState((prev) => ({ ...prev, isOpen: false, resolveFn: null }));
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <PromptModal
        isOpen={modalState.isOpen}
        title={modalState.options.title}
        message={modalState.options.message}
        type="confirm"
        confirmText={modalState.options.confirmText || 'Confirm'}
        cancelText={modalState.options.cancelText || 'Cancel'}
        isDangerous={modalState.options.isDangerous ?? false}
        onConfirm={handleConfirm}
        onClose={handleClose}
      />
    </ConfirmContext.Provider>
  );
};

export const useConfirm = (): ((options: ConfirmOptions) => Promise<boolean>) => {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return context.confirm;
};
