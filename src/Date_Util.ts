
export function getTodayString(): string {
  const today = new Date();
  const yy = (today.getFullYear() % 100).toString().padStart(2, "0");
  const mm = (today.getMonth() + 1).toString().padStart(2, "0");
  const dd = today.getDate().toString().padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

export function getCurrentHour(): string {
  return new Date().getHours().toString().padStart(2, "0");
}

export function formatTime(yyMMddHHMM: string): string {
  // Eingabe: "2508242208" → Ausgabe: "22:08"
  return yyMMddHHMM.slice(-4, -2) + ":" + yyMMddHHMM.slice(-2);
}