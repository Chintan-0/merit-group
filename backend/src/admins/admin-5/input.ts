import { RequestError } from '../../http.js';

export function text(value: unknown, name: string, max = 200): string {
  const result = typeof value === 'string' ? value.trim() : '';
  if (!result || result.length > max) throw new RequestError(400, 'Invalid ' + name);
  return result;
}
export const optional = (value: unknown, name: string, max = 200) =>
  value === undefined || value === null || value === '' ? null : text(value, name, max);
export function oneOf<T extends string>(value: unknown, list: readonly T[], name: string): T {
  if (!list.includes(value as T)) throw new RequestError(400, 'Invalid ' + name);
  return value as T;
}
export function uuid(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))
    throw new RequestError(400, 'Invalid ID');
  return value;
}
export function email(value: unknown): string {
  const result = text(value, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) throw new RequestError(400, 'Invalid email');
  return result;
}
export const skills = (value: unknown) => (optional(value, 'skills', 1000) ?? '').split(',').map(s => s.trim()).filter(Boolean);
