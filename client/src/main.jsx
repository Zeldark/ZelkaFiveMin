import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import '../../hub/client/hub.css';
import { unlockAudioOnGesture } from '../../hub/client/sfx.js';

unlockAudioOnGesture();

createRoot(document.getElementById('root')).render(<App />);
