import Image from 'next/image';

export interface Photo {
  url: string;
  width: number;
  height: number;
}

/** The photo of a paper. The page keeps room for it, so nothing jumps when it shows. */
export function PaperPhoto({ photo, alt }: { photo: Photo; alt: string }) {
  return (
    <Image
      className="paper"
      src={photo.url}
      width={photo.width}
      height={photo.height}
      alt={alt}
    />
  );
}
