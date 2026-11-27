/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        jira: {
          blue: '#0052CC',
          darkBlue: '#172B4D',
          lightBlue: '#DEEBFF',
          grayBg: '#F4F5F7',
          border: '#DFE1E6',
          textMuted: '#6B778C',
          textDark: '#172B4D',
          tagBug: '#DE350B',
          tagStory: '#00875A',
          tagTask: '#0052CC'
        }
      }
    },
  },
  plugins: [],
}
