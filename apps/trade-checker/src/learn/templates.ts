const PLACEHOLDER = /\{([a-z0-9-]+)\}/g;

/** Replaces each {name} that has a value. Any other {name} stays in place. */
export function fillTemplate(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(PLACEHOLDER, (whole: string, name: string) => {
    const value = Object.prototype.hasOwnProperty.call(values, name) ? values[name] : undefined;
    return value === undefined ? whole : value;
  });
}

/** The placeholder names of a template, sorted, each once. */
export function placeholders(template: string): readonly string[] {
  const names = new Set<string>();
  for (const match of template.matchAll(PLACEHOLDER)) {
    const name = match[1];
    if (name !== undefined) names.add(name);
  }
  return [...names].sort();
}
