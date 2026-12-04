export default function TopStatusBar() {
  return (
    <div className="flex items-center justify-between px-4 h-10 text-sm font-semibold shrink-0">
      <span>9:41</span>
      <div className="flex items-center gap-1 text-xs">
        <span>5G</span>
        <span>●</span>
      </div>
    </div>
  );
}
