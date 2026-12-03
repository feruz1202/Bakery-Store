import { useState } from "react"

/** Selection state helper for tables */
export function useSelection(rows = []) {
  const [ids, setIds] = useState(() => new Set())
  const visible = rows.map((r) => r._id)
  const all = visible.length > 0 && visible.every((id) => ids.has(id))
  const some = visible.some((id) => ids.has(id))
  return {
    ids: [...ids],
    count: ids.size,
    has: (id) => ids.has(id),
    toggle: (id, on) => setIds((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n }),
    all,
    some: some && !all,
    toggleAll: (on) => setIds((s) => { const n = new Set(s); visible.forEach((id) => (on ? n.add(id) : n.delete(id))); return n }),
    clear: () => setIds(new Set()),
  }
}
