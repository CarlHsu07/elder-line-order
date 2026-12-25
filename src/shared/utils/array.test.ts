import { describe, expect, it } from 'vitest';
import { moveArrayItem } from './array';

describe('moveArrayItem', () => {
  it('能正確往上與往下移動元素且不突變原陣列', () => {
    const origin = ['a', 'b', 'c'];
    expect(moveArrayItem(origin, 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveArrayItem(origin, 1, 1)).toEqual(['a', 'c', 'b']);
    expect(origin).toEqual(['a', 'b', 'c']);
  });

  it('越界時直接回傳原陣列參照', () => {
    const origin = ['a', 'b'];
    expect(moveArrayItem(origin, 0, -1)).toBe(origin);
    expect(moveArrayItem(origin, 1, 1)).toBe(origin);
    expect(moveArrayItem(origin, -1, 1)).toBe(origin);
  });
});
