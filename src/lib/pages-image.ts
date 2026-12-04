// GitHub Pages can't resize photos, so smaller copies are made ahead of time (public/img/480 and public/img/960)
export default function pagesImage({ src, width }: { src: string; width: number }) {
  const size = width <= 480 ? "480/" : width <= 1200 ? "960/" : "";
  const file = size ? src.replace(/^\/img\/(.+)\.jpg$/, `/img/${size}$1.webp`) : src;
  return `${process.env.NEXT_PUBLIC_BASE ?? ""}${file}`;
}
