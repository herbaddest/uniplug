import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#D97745',
          'orange-hover': '#C26332',
          'orange-light': '#FDF2EB',
          ivory: '#F6F1E8',
          'ivory-light': '#FAF7F2',
          'ivory-dark': '#ECE4D6',
          charcoal: '#242B32',
          'charcoal-light': '#38424D',
          'charcoal-dark': '#181E24',
          gold: '#E5B94B',
          'gold-light': '#FEF8EA',
          border: '#E3DAC9',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
