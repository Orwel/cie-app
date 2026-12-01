/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        noche: { DEFAULT: '#0e0f13', 2: '#15171d', 3: '#1c1e26' },
        ambar: { DEFAULT: '#f2a541', claro: '#ffd9a0' },
        crema: '#f4efe6',
        gris: '#a7a29a',
        verde: '#3c8c6e',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-grotesk)', 'var(--font-inter)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
