// // import { StrictMode } from 'react'
// // import { createRoot } from 'react-dom/client'
// // import './index.css'
// // import App from './App.jsx'

// // createRoot(document.getElementById('root')).render(
// //   <StrictMode>
// //     <App />
// //   </StrictMode>,
// // )


// // TEMPORARY diagnostic: finds which file in src/ is broken.
// const files = import.meta.glob(['./**/*.{js,jsx}', '!./main.jsx'])

// const out = document.createElement('pre')
// out.style.cssText = 'padding:20px;font:14px/1.6 monospace;white-space:pre-wrap;color:#111;background:#fff'
// out.textContent = 'Checking files...\n'
// document.body.appendChild(out)

// ;(async () => {
//   let bad = 0
//   for (const [path, load] of Object.entries(files)) {
//     try {
//       await load()
//     } catch (e) {
//       bad += 1
//       out.textContent += `\nBROKEN: ${path}\n   ${e?.message || e}\n`
//     }
//   }
//   out.textContent += bad
//     ? `\n${bad} file(s) failed. Send me a screenshot of this page.`
//     : '\nAll files loaded fine.'
// })()

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)