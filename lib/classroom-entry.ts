/** Public entry intent is navigation only; it never grants a role or access. */
export type ClassroomEntry = 'classroom' | 'pilot';
export function classroomEntry(search: string): ClassroomEntry | null {
  const value = new URLSearchParams(search).get('entry');
  return value === 'classroom' || value === 'pilot' ? value : null;
}
export function classroomDestination(entry: ClassroomEntry): string {
  return entry === 'pilot' ? '/classroom?pilot=first-findings' : '/classroom';
}
export function learningReturnPath(pathname: string, search: string): string {
  const entry = pathname === '/learn' ? classroomEntry(search) : null;
  return entry ? '/learn?entry=' + entry : pathname;
}
