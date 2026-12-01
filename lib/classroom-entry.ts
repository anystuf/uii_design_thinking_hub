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
  if (pathname !== '/learn') return pathname;
  const entry = classroomEntry(search);
  if (entry) return '/learn?entry=' + entry;
  // Preserve only known public learning topics across OAuth and email confirmation.
  const topic = new URLSearchParams(search).get('topic');
  const allowedTopics = ['foundations', 'empathy', 'framing', 'ideation', 'prototyping', 'iteration'];
  return topic && allowedTopics.includes(topic) ? '/learn?topic=' + topic : pathname;
}
