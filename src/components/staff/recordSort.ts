import { ref } from 'vue';

type Direction = 'ascending' | 'descending';

export function useRecordSort<Key extends string>(initialKey: Key, initialDirection: Direction) {
  const active = ref<Key>(initialKey);
  const order = ref<Direction>(initialDirection);
  const direction = (key: Key) => active.value === key ? order.value : undefined;

  function select(key: Key, defaultOrder: Direction = 'ascending') {
    order.value = active.value === key ? (order.value === 'ascending' ? 'descending' : 'ascending') : defaultOrder;
    active.value = key;
  }

  function sort<T>(rows: readonly T[], value: (row: T, key: Key) => string | number): T[] {
    return [...rows].sort((a, b) => {
      const first = value(a, active.value);
      const second = value(b, active.value);
      const difference = typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first).localeCompare(String(second), 'en-PH', { numeric: true });
      return order.value === 'ascending' ? difference : -difference;
    });
  }

  return { direction, select, sort };
}

const formatter = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });

export function recordTime(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') {
    return value.toMillis();
  }
  return 0;
}

export function recordDate(value: unknown): string {
  const time = recordTime(value);
  return Number.isFinite(time) && time > 0 ? formatter.format(time) : '—';
}
