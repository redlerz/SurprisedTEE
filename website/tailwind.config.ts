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
        pink: {
          500: '#FF3366',
          600: '#E62E5C',
        },
        dark: {
          900: '#0a0a0a',
          800: '#151515',
          700: '#1a1a1a',
        },
        teal: {
          500: '#00D4AA',
        },
        purple: {
          500: '#7C4DFF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
