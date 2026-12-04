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
  primaryColor: 'blueprint',
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  fontFamilyMonospace: 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  colors: {
    blueprint: [
      '#EFF4F8', '#DCE7F0', '#BACFDE', '#99B8D1', '#7AA2C4',
      '#5C88AE', '#356896', '#2B547A', '#21415E', '#172E42',
    ],
    sage: [
      '#F0F5F1', '#DCE7DE', '#B9CEBE', '#9FBDA5', '#84A98C',
      '#618C6A', '#3B6E47', '#2F5838', '#24432B', '#182E1D',
    ],
    violet: [
      '#F4F1F8', '#E5DEF0', '#CBC0E1', '#B8A8D3', '#A896C8',
      '#8470AA', '#634D8E', '#4F3E72', '#3B2E56', '#281F3A',
    ],
    gold: [
      '#F8F4EC', '#EFE5D2', '#DFCCA8', '#D3BA88', '#C9A86A',
      '#AA8747', '#8B6929', '#705420', '#543F18', '#392A10',
    ],
    teal: [
      '#E6FFFA', '#B2F5EA', '#81E6D9', '#4FD1C5', '#38B2AC',
      '#319795', '#0F766E', '#115E59', '#134E4A', '#042F2E',
    ],
    amber: [
      '#FDF6EC', '#F9E6CE', '#F0C999', '#E5B173', '#D99B52',
      '#BD7D33', '#9A5B13', '#7A470E', '#5A340A', '#3D2306',
    ],
    coral: [
      '#FDF1EE', '#F9DDD7', '#F2B8AD', '#E9988A', '#E07A68',
      '#CA5D4A', '#B84330', '#963526', '#74281C', '#521B12',
    ],
    rose: [
      '#FBF2F6', '#F4DFE8', '#E6BCD0', '#D8A0B8', '#C985A2',
      '#AF6686', '#8F3F65', '#733151', '#57243D', '#3B1829',
    ],
    mono: [
      '#F5F3EE', '#E5E2DC', '#D0CDC5', '#B5B2A8', '#98958B',
      '#737067', '#57554E', '#3E3E38', '#2E2E2A', '#1A1A18',
    ],
  },
  components: {
    Select: {
      defaultProps: {
        radius: 'md',
        checkIconPosition: 'right',
        maxDropdownHeight: 260,
        comboboxProps: {
          shadow: 'md',
          offset: 6,
          transitionProps: { transition: 'pop', duration: 120 },
        },
      },
    },
    MultiSelect: {
      defaultProps: {
        radius: 'md',
        checkIconPosition: 'right',
        maxDropdownHeight: 260,
        comboboxProps: {
          shadow: 'md',
          offset: 6,
          transitionProps: { transition: 'pop', duration: 120 },
        },
      },
    },
    TextInput: {
      defaultProps: {
        radius: 'md',
      },
    },
    NumberInput: {
      defaultProps: {
        radius: 'md',
      },
    },
    Textarea: {
      defaultProps: {
        radius: 'md',
      },
    },
    DateInput: {
      defaultProps: {
        radius: 'md',
      },
    },
    InputBase: {
      defaultProps: {
        radius: 'md',
      },
    },
    Menu: {
      defaultProps: {
        radius: 'md',
        shadow: 'md',
        offset: 6,
      },
    },
    Popover: {
      defaultProps: {
        radius: 'md',
        shadow: 'md',
        offset: 6,
      },
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: '#7AA2C4',
          colorBackground: '#1C1C1A',
          colorInputBackground: '#171715',
          colorText: '#F2F0EA',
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
