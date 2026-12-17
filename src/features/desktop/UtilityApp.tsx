import { collections, modeUrl } from '../../app/routes';
import type { YearLevel } from '../../types/content';
import { Icon } from '../../ui/Icon';
import { ContinueSession } from '../study/ContinueSession';
import type { StudySessions } from '../study/session';
import { collectionInfo } from './library';

const instructions = {
  reviewers: 'Read a section, then try its self-checks before revealing the explanations.',
  assessments: 'Take a fixed set of questions. Submit your answers to see your score and review mistakes.',
  practice: 'Choose topics and a question count to build a practice exam from the available bank.',
};

export function UtilityApp({ view, year, sessions }: {
  view: 'continue' | 'guide'; year: YearLevel; sessions: StudySessions;
}) {
  if (view === 'continue') return <section class="session-journal">
    <header><Icon name="resume" /><h3>Your study sessions</h3></header>
    <ContinueSession sessions={sessions} year={year} />
  </section>;
  return <article class="study-handbook">
    <header><Icon name="compass" /><h3>Three ways to study</h3></header>
    {collections.map(mode => <section key={mode}>
      <Icon name={collectionInfo[mode].icon} />
      <div><h4><a href={modeUrl(year, mode)}>{collectionInfo[mode].title}</a></h4>
        <p>{instructions[mode]}</p></div>
    </section>)}
    <p>The timer counts up. In exam mode, moving to the next question locks your answer. Check the taskbar for save status.</p>
  </article>;
}
