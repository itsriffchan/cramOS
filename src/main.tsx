import { render } from 'preact';
import { App } from './app/App';
import './styles/app.css';

const root = document.getElementById('app');
if (!root) throw new Error('CramOS application root is missing.');
render(<App />, root);
