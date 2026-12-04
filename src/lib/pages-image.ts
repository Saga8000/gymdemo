// GitHub Pages can't resize photos, so it serves the files as they are
export default function pagesImage({ src }: { src: string; width: number }) {
  return `${process.env.NEXT_PUBLIC_BASE ?? ""}${src}`;
}
