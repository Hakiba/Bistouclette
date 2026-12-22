import type { ImgHTMLAttributes } from "react";
import styled from "styled-components";

/* Photos servies telles quelles : next/image n'optimiserait rien (`unoptimized`). */

/** Photo qui remplit son cadre. `$focus` : point gardé visible, `$zoom` : agrandissement autour de ce point. */
export const Photo = styled.img<{ $focus?: string; $zoom?: number }>`
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: ${({ $focus = "50% 50%" }) => $focus};
  transform-origin: ${({ $focus = "50% 50%" }) => $focus};
  transform: ${({ $zoom }) => ($zoom ? `scale(${$zoom})` : "none")};
`;

type TeamPhotoProps = Pick<ImgHTMLAttributes<HTMLImageElement>, "alt" | "loading" | "className" | "fetchPriority"> & {
  sizes?: string;
  $focus?: string;
  $zoom?: number;
};

/** La photo du club, en trois tailles : un téléphone ne charge pas la grande. */
export function TeamPhoto({
  alt = "Six membres du club, de dos, en maillots bleus numérotés devant un lac d’Auvergne",
  sizes = "100vw",
  loading = "lazy",
  ...props
}: TeamPhotoProps) {
  return (
    <Photo
      src='/photos/equipe-1080.webp'
      srcSet='/photos/equipe-720.webp 720w, /photos/equipe-1080.webp 1080w, /photos/equipe-1440.webp 1440w'
      sizes={sizes}
      alt={alt}
      loading={loading}
      width={1440}
      height={1440}
      {...props}
    />
  );
}
