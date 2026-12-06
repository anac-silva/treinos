import { createContext, useContext } from 'react';

export const DemoLibraryContext = createContext(null);

/** Biblioteca de vídeos do personal (vídeos do site que ele mantém + links próprios). */
export function useDemoLibrary() {
  const library = useContext(DemoLibraryContext);
  if (!library) throw new Error('Biblioteca de vídeos indisponível fora do DemoLibraryProvider.');
  return library;
}
