/** Ateş Hukuk — Tailwind yapılandırması (CDN'deki ayarın aynısı) */
module.exports = {
  content: ["./*.html", "./blog/*.html"],
  theme: {
    extend: {
      colors: { 'ates-navy': '#001f3f', 'ates-gold': '#C5A065' },
      fontFamily: { heading: ['Playfair Display', 'serif'], body: ['Montserrat', 'sans-serif'] },
    },
  },
};
