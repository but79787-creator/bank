export type KeyboardKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "00" | "back";

export default function DemoKeyboard({ onKey }: { onKey: (key: KeyboardKey) => void }) {
  return <div onClick={() => onKey("0")} />;
}
