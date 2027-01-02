// One aggregate per pet and a shared daily streak. Store no task names or activity log.
const key = "mochi.progress.1";
export const reward = 30;
const threshold = 100;
type Progress = {
  pets: Record<string, number>;
  day: number;
  streak: number;
};
function count(n: unknown) {
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : 0;
}

// Convert local calendar dates to day numbers. DST days need not last 24 hours.
function dayOf(date: Date) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
}

export function journal(storage: () => Pick<Storage, "getItem" | "setItem">) {
  const data: Progress = { pets: Object.create(null), day: 0, streak: 0 };
  let saved = true;
  try {
    const raw = JSON.parse(storage().getItem(key) || "{}");
    data.day = count(raw.day);
    data.streak = count(raw.streak);
    for (const [id, xp] of Object.entries(raw.pets ?? {}))
      data.pets[id] = count(xp);
  } catch {
    saved = false;
  }
  function read(id: string, at = new Date()) {
    const xp = data.pets[id] ?? 0;
    return {
      level: 1 + Math.floor(xp / threshold),
      xp: xp % threshold,
      threshold,
      streak: dayOf(at) - data.day > 1 ? 0 : data.streak,
      saved,
    };
  }
  function finish(id: string, at = new Date()) {
    const before = read(id, at);
    const day = dayOf(at);
    if (day > data.day) {
      data.day = day;
      data.streak = before.streak + 1;
    }
    data.pets[id] = (data.pets[id] ?? 0) + reward;
    try {
      storage().setItem(key, JSON.stringify(data));
      saved = true;
    } catch {
      saved = false;
    }
    const after = read(id, at);
    return { ...after, leveled: after.level > before.level };
  }
  return { read, finish };
}

export const progress = journal(() => localStorage);
