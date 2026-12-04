import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { OVERLAY_ROOT_ID } from "./PhoneFrame";
import "./sheet.css";

const EXIT_MS = 200;

export default function Sheet({
  open,
  onClose,
  children,
  className = "",
  dimClose = true,
  dimTop = 0,
}: {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  className?: string;
  dimClose?: boolean;
  dimTop?: number;
}) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(t);
  }, [open]);

  const root = typeof document !== "undefined" ? document.getElementById(OVERLAY_ROOT_ID) : null;
  if (!(open || mounted) || !root) return null;
  return createPortal(
    <div className={`sheet ${open ? "" : "sheet--closing"} ${className}`}>
      <div className="sheet__dim" style={dimTop ? { top: dimTop } : undefined} onClick={dimClose ? onClose : undefined} />
      <div className="sheet__panel" role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    root
  );
}
