/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // record images are full https URLs on AEM publish or delivery; rendered with <img>, so no
    // remotePatterns are needed
    unoptimized: true,
  },
};

export default nextConfig;
