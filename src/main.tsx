import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (SIL OFL). Unused subsets are never downloaded (unicode-range).
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/fraunces/opsz-italic.css'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/caveat/500.css'
import './styles/tokens.css'
import './styles/base.css'
import { bakery, catalogue } from '@bakery'
import App from './App'
import { assertValidConfig } from './services/config/validateConfig'
import { BakeryProvider } from './state/BakeryProvider'
import { applyTheme } from './theme/applyTheme'

if (import.meta.env.DEV) assertValidConfig(bakery, catalogue)
applyTheme(bakery.theme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BakeryProvider bakery={bakery} catalogue={catalogue}>
      <App />
    </BakeryProvider>
  </StrictMode>,
)
