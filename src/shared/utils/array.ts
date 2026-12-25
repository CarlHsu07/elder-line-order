/**
 * 將陣列中指定索引的元素往上 (-1) 或往下 (+1) 移動一格；若越界則回傳原陣列參照
 */
export function moveArrayItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const targetIndex = index + direction;
  if (index < 0 || index >= items.length || targetIndex < 0 || targetIndex >= items.length) {
    return items;
  }

  const next = [...items];
  const [moved] = next.splice(index, 1);
  if (moved === undefined) {
    return items;
  }
  next.splice(targetIndex, 0, moved);
  return next;
}
