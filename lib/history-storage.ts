export interface LocalResumeHistoryItem {
  id: string;
  file_name: string;
  ats_score: number;
  job_match_score: number | null;
  overall_grade: string;
  created_at: string;
}

const storageKey = (userId: string) => `resumeiq_history_${userId}`;

export function getLocalResumeHistory(userId: string): LocalResumeHistoryItem[] {
  if (typeof window === "undefined" || !userId) return [];
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalResumeHistory(
  userId: string,
  item: Omit<LocalResumeHistoryItem, "id" | "created_at"> & {
    id?: string;
    created_at?: string;
  }
) {
  if (typeof window === "undefined" || !userId) return;
  try {
    const existing = getLocalResumeHistory(userId);
    const entry: LocalResumeHistoryItem = {
      id: item.id || `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file_name: item.file_name,
      ats_score: item.ats_score,
      job_match_score: item.job_match_score ?? null,
      overall_grade: item.overall_grade,
      created_at: item.created_at || new Date().toISOString(),
    };
    const updated = [entry, ...existing].slice(0, 50);
    localStorage.setItem(storageKey(userId), JSON.stringify(updated));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function mergeResumeHistory(
  remote: LocalResumeHistoryItem[],
  local: LocalResumeHistoryItem[]
): LocalResumeHistoryItem[] {
  const combined = [...remote];
  for (const localItem of local) {
    const localTime = new Date(localItem.created_at).getTime();
    const isDuplicate = combined.some((remoteItem) => {
      if (remoteItem.id === localItem.id) return true;
      const sameFileAndScore =
        remoteItem.file_name === localItem.file_name &&
        remoteItem.ats_score === localItem.ats_score;
      const remoteTime = new Date(remoteItem.created_at).getTime();
      return sameFileAndScore && Math.abs(remoteTime - localTime) < 120_000;
    });
    if (!isDuplicate) {
      combined.push(localItem);
    }
  }
  return combined.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}
