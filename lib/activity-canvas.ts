/** Store eight text sketches in the existing server-validated idea pool field.
 * Legacy free text is preserved exactly and is not silently converted.
 */
export function parseCrazyEight(value: string): string[] | null {
  if (!value.trim()) return Array.from({length:8}, () => '');
  const lines = value.split('\n');
  if (lines.length !== 8 || lines.some((line, index) => !line.startsWith((index+1)+'. '))) return null;
  return lines.map(line => line.slice(3));
}
export function serializeCrazyEight(ideas: readonly string[]): string {
  return Array.from({length:8}, (_, index) => (index+1)+'. '+(ideas[index] ?? '').replace(/[\r\n]/g,' ').slice(0,500)).join('\n');
}
export function activityFieldFilled(slug: string, key: string, value: string): boolean {
  if (slug === 'idea-cards' && key === 'ideas') {
    const ideas = parseCrazyEight(value);
    if (ideas) return ideas.every(idea => !!idea.trim());
  }
  return !!value.trim();
}
