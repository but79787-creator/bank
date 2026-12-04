const ITEMS = [
  { label: "상품", icon: "🛍️" },
  { label: "자산", icon: "📊" },
  { label: "지갑", icon: "👛" },
  { label: "혜택", icon: "🎁" },
  { label: "부동산", icon: "🏠" },
];

export default function BottomNav() {
  return (
    <nav className="grid grid-cols-5 border-t border-gray-100 bg-white shrink-0">
      {ITEMS.map((item) => (
        <button
          key={item.label}
          className="flex flex-col items-center gap-1 py-2 text-[11px] text-gray-500"
        >
          <span className="text-lg leading-none">{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  );
}
