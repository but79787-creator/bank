import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { OVERLAY_ROOT_ID } from "./PhoneFrame";
import "./sheet.css";

const EXIT_MS = 220;

/**
 * Bottom sheet rendered over the whole phone (status bar text stays on top).
 * Content and its styling belong to the caller; this only handles the dim,
 * slide animation and dismissal.
 */
export default function Sheet({
  open,
  onClose,
  children,
  className = "",
  dimClose = true,
}: {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  className?: string;
  dimClose?: boolean;
}) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(raf);
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(t);
  }, [open]);

  const root = typeof document !== "undefined" ? document.getElementById(OVERLAY_ROOT_ID) : null;
  if (!mounted || !root) return null;
  return createPortal(
    <div className={`sheet ${shown ? "sheet--shown" : ""} ${className}`}>
      <div className="sheet__dim" onClick={dimClose ? onClose : undefined} />
      <div className="sheet__panel" role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    root
  );
}
