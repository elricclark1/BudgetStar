import React from 'react'
import ReactDOM from 'react-dom/client'
import { MantineProvider, createTheme } from '@mantine/core'
import { DatesProvider } from '@mantine/dates'
import { ClerkProvider } from '@clerk/clerk-react'
import { dark } from '@clerk/themes'
import dayjs from 'dayjs'
import 'dayjs/locale/en'
import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import './index.css'
import App from './App'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || "pk_test_cmVsYXRpdmUtbGlvbmVzcy03ODg0LmNsZXJrLmFjY291bnRzLmRldiQ";

// Force dayjs to use Sunday as the first day of the week for the 'en' locale
dayjs.locale({
  ...dayjs.Ls['en'],
  weekStart: 0,
});

const theme = createTheme({
  primaryColor: 'teal',
  colors: {
    teal: [
      '#f0fdfa',
      '#ccfbf1',
      '#99f6e4',
      '#5eead4',
      '#2dd4bf', // This is our new Aquamarine accent
      '#14b8a6',
      '#0d9488',
      '#0f766e',
      '#115e59',
      '#134e4a',
    ],
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: '#14b8a6',
          colorBackground: '#18181b',
          colorInputBackground: '#27272a',
          colorText: '#f4f4f5',
        },
      }}
    >
      <MantineProvider theme={theme} defaultColorScheme="dark">
        <DatesProvider settings={{ firstDayOfWeek: 0, weekendDays: [0], locale: 'en' }}>
          <App />
        </DatesProvider>
      </MantineProvider>
    </ClerkProvider>
  </React.StrictMode>,
)
