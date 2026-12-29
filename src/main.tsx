import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/chakra-petch/latin-500.css'
import '@fontsource/chakra-petch/latin-700.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import App from './App'
import Rescue from './ui/Rescue'
createRoot(document.getElementById('root')!).render(<Rescue><App /></Rescue>)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
