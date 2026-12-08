import { grantParts, subjectInfo, subjectsOf, type GrantCatalog } from '../../bridges/grants.js';
import type { PluginAlert, PluginRow } from '../../bridges/plugins.js';

/** The grants of one subject, as a plugin's page lists them: the host's words for the subject, and the operations named. */
export interface SubjectGrants {
  subject: string;
  title: string;
  description: string;
  /** The operations the grants name, a group or `*` among them, in the order they were written. */
  operations: string[];
}

/**
 * A list of grants by the subject each names, in the catalog's order, each
 * with the title and words the host's `ahpd.grants` gives it; a subject the
 * catalog lacks, such as one of a plugin that is not loaded, is named as it
 * is written.
 */
export function grantsBySubject(grants: readonly string[] | undefined, catalog: GrantCatalog): SubjectGrants[] {
  const list = grants ?? [];
  return subjectsOf(list, catalog).map((subject) => {
    const info = subjectInfo(subject, catalog, list);
    const operations = [...new Set(list.map(grantParts).filter((one) => one.subject === subject).map((one) => one.operation))];
    return { subject, title: info.title, description: info.description, operations };
  });
}

/**
 * Grants as a person reads them: the host's title for each subject, then the
 * operations named, one subject after another, as "Sessions: create; Chats: send".
 */
export function grantsInWords(grants: readonly string[] | undefined, catalog: GrantCatalog): string {
  return grantsBySubject(grants, catalog).map((one) => `${one.title}: ${one.operations.join(', ')}`).join('; ');
}

/**
 * What a plugin's grant notice says: its title and the grants its manifest
 * asks for and its entry lacks, in words; nothing, and no notice, once the
 * entry holds them all. A revoke of a grant the manifest asks for brings it
 * back with the next row.
 */
export function grantNotice(id: string, row: PluginRow, catalog: GrantCatalog): { title: string; grants: string } | undefined {
  const ungranted = row.ungranted ?? [];
  return ungranted.length === 0 ? undefined : { title: row.title ?? id, grants: grantsInWords(ungranted, catalog) };
}

/** Whether a plugin that is otherwise ready waits for a grant its manifest asks for and its entry lacks. */
export const waitsForGrant = (row: PluginRow): boolean => row.state === 'ready' && (row.ungranted?.length ?? 0) > 0;

/** The words of ahpd's load line for a grant the entry lacks; the line has no `ref` to tell it by. */
const GRANT_LINE = 'which its entry does not grant';

/**
 * A row's alerts without ahpd's load line for the grants its entry lacks,
 * while the row says them itself through `ungranted`; every alert otherwise.
 */
export function withoutGrantLine(alerts: readonly PluginAlert[] | undefined, row: PluginRow): PluginAlert[] {
  const all = alerts ?? [];
  return (row.ungranted?.length ?? 0) === 0 ? [...all] : all.filter((alert) => !alert.text.includes(GRANT_LINE));
}
