import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as labsComponents from 'vuetify/labs/components'
import * as directives from 'vuetify/directives'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'

export default createVuetify({
  components: { ...components, ...labsComponents },
  directives,
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
  theme: {
    defaultTheme: 'aychabela',
    themes: {
      aychabela: {
        dark: false,
        colors: {
          primary: '#F070B8',
          'on-primary': '#FFFFFF',
          'primary-container': '#FFD8EC',
          'on-primary-container': '#3D0021',
          secondary: '#C8527F',
          'on-secondary': '#FFFFFF',
          'secondary-container': '#FFD9E3',
          'on-secondary-container': '#3E0020',
          tertiary: '#9C5FA0',
          'on-tertiary': '#FFFFFF',
          background: '#FFF5FA',
          'on-background': '#21001A',
          surface: '#FFFBFE',
          'on-surface': '#21001A',
          'surface-variant': '#FFE8F1',
          'on-surface-variant': '#4D3041',
          error: '#B3261E',
          'on-error': '#FFFFFF',
          outline: '#7F5270',
          'outline-variant': '#E8BCCE',
          success: '#386A20',
          warning: '#8C4300',
          info: '#9C5FA0',
        },
      },
    },
  },
  defaults: {
    VBtn: { rounded: 'lg' },
    VCard: { rounded: 'xl' },
    VTextField: { variant: 'outlined', density: 'comfortable', rounded: 'lg' },
    VSelect: { variant: 'outlined', density: 'comfortable', rounded: 'lg' },
    VChip: { rounded: 'lg' },
  },
})
