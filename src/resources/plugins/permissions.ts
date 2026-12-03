import { grantParts, subjectInfo, subjectsOf, type GrantCatalog } from '../../bridges/grants.js';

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
