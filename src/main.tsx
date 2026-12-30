import '@fontsource/sofia-sans/latin-400.css'
import '@fontsource/sofia-sans/latin-700.css'
import '@fontsource/sofia-sans-extra-condensed/latin-700.css'
import '@fontsource/sofia-sans-extra-condensed/latin-800.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import App from './App'
import Rescue from './ui/Rescue'
createRoot(document.getElementById('root')!).render(<Rescue><App /></Rescue>)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
