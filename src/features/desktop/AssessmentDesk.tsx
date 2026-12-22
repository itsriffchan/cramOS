import type { ContentManifest, YearLevel } from '../../types/content';
import { modeUrl } from '../../app/routes';
import { ModeMaterials } from './ModeApp';

export function AssessmentDesk({ manifest, year, subjectId, recent }: {
  manifest: ContentManifest; year: YearLevel; subjectId: string | null; recent: Record<string, number>;
}) {
  const subjects = manifest.subjects.filter(subject => subject.yearLevels.includes(year) &&
    manifest.resources.some(resource => resource.subjectId === subject.id && resource.kind === 'assessment'));
  const subject = subjects.find(subject => subject.id === subjectId);
  return <div class="assessment-desk">
    {subject ? <div class="assessment-writing-mat"><section class="assessment-papers">
      <a class="back-link" href={modeUrl(year, 'assessments')}>All subjects</a>
      <ModeMaterials manifest={manifest} year={year} collection="assessments" subject={subject} recent={recent} />
    </section></div> : subjectId ? <section class="assessment-papers"><h3>Subject unavailable</h3><p>This subject has no assessment papers for this year.</p><a href={modeUrl(year, 'assessments')}>All subjects</a></section>
      : <section class="assessment-desk-home assessment-writing-mat" aria-label="Assessment subjects">
        <header class="assessment-plaque"><small>{['First', 'Second', 'Third'][year - 1]} Year</small><h3>Examination papers</h3></header>
        {subjects.length ? <div class="assessment-folders">{subjects.map(subject => {
          const count = manifest.resources.filter(resource => resource.subjectId === subject.id && resource.kind === 'assessment').length;
          return <a class="assessment-folder" aria-label={subject.title + ", " + (subject.courseCode ?? "Course code TBA") + ", " + count + (count === 1 ? " paper" : " papers")} key={subject.id} href={modeUrl(year, 'assessments', subject.id)}>
            <span class="assessment-folder-tab">{subject.courseCode ?? 'Course code TBA'}</span>
            <span class="assessment-folder-label"><svg viewBox="0 0 80 66" aria-hidden="true"><path d="M40 17Q24 6 7 10V50Q24 46 40 57Q56 46 73 50V10Q56 6 40 17V57 M14 20Q24 19 33 24 M14 28Q24 27 33 32 M14 36Q24 35 33 40 M47 24Q56 19 66 20 M47 32Q56 27 66 28 M47 40Q56 35 66 36" /></svg><strong>{subject.title}</strong><small>{count} {count === 1 ? 'paper' : 'papers'}</small></span>
          </a>;
        })}</div> : <div class="assessment-papers"><h4>No subjects yet</h4><p>Materials for this year are still to come.</p></div>}
      </section>}
  </div>;
}
