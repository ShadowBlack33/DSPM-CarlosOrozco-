import type { Gif } from '../types';
import GifCard from './GifCard';

interface Props {
  gifs: Gif[];
  onAbrir: (gif: Gif) => void;
}

/** Grilla tipo mosaico (columnas CSS) para que cada GIF conserve su proporción */
export default function GifGrid({ gifs, onAbrir }: Props) {
  return (
    <div className="gif-grid">
      {gifs.map((gif) => (
        <GifCard key={gif.id} gif={gif} onAbrir={onAbrir} />
      ))}
    </div>
  );
}
