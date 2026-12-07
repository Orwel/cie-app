/** @type {import('next').NextConfig} */
const nextConfig = {
  // Los embeds de Airbnb manejan sus propias imágenes
  // No necesitamos configuración especial de imágenes remotas
  images: {
    unoptimized: false,
    formats: ['image/avif', 'image/webp'],
  },
  // El local ahora vive en /arriendos (a donde lleva el QR del pliego).
  // Los enlaces y QR viejos de /local siguen funcionando.
  async redirects() {
    return [{ source: '/local', destination: '/arriendos', permanent: true }];
  },
};

module.exports = nextConfig; 