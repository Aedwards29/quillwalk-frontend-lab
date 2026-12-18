import { useEffect, useId, useRef, type ReactNode } from 'react';
import { translate } from '../i18n';

interface DialogProps {
  open: boolean;
  title: string;
  onClose(): void;
  children: ReactNode;
}

/** Native <dialog>: focus trapping, Esc to close and inert background come from the platform. */
export function Dialog({ open, title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="qw-lantern m-auto w-[min(92vw,30rem)] p-0 text-parchment backdrop:bg-night/80"
    >
      <div className="p-6 sm:p-8">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl text-parchment">{title}</h2>
          <button type="button" className="qw-btn qw-btn--quiet -mr-3 -mt-2 px-3" onClick={onClose} aria-label={translate('Close')}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
