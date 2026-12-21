import { render } from 'preact';
import { App } from './app/App';
import './styles/app.css';
import './styles/desktop.css';
import './styles/app-identities.css';
import './styles/reviewer.css';
import './styles/study.css';
import './styles/progress.css';

const root = document.getElementById('app');
if (!root) throw new Error('CramOS application root is missing.');
render(<App />, root);
import './styles/assessments.css';
