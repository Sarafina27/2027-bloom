export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ...Object.fromEntries(['plum','aubergine','mauve','blush','cream','ivory','brown','heading','accent','danger'].map((n) => [n, `rgb(var(--${n}) / <alpha-value>)`])), onshell: '#FFFCF7', sage: '#A5AD91', olive: '#777E58', champagne: '#C6A66B', rose: '#C98D9C' },
      fontFamily: { serif: ['"Cormorant Garamond"', 'Georgia', 'serif'], sans: ['"DM Sans"', 'system-ui', 'sans-serif'], script: ['Caveat', 'cursive'] },
    },
  },
};
