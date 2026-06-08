export interface IeltsMiniListeningTrack {
  id: string;
  bookId: string;
  test: number;
  section: number;
  title: string;
  format: 'mp3' | 'm4a';
  durationSeconds: number | null;
  url: string;
  sourceName: string;
}

export interface IeltsMiniBook {
  id: string;
  title: string;
  sourceTitle: string;
  pdfUrl: string;
  textUrl: string;
  pageCount: number | null;
  extractedTextChars: number;
  listeningTracks: IeltsMiniListeningTrack[];
}

export interface IeltsMiniWritingResource {
  id: string;
  title: string;
  sourceTitle: string;
  pdfUrl: string;
  textUrl: string;
  pageCount: number | null;
  extractedTextChars: number;
}

export interface IeltsMiniManifest {
  id: string;
  title: string;
  description: string;
  sourceFolder: string;
  books: IeltsMiniBook[];
  writingResources: IeltsMiniWritingResource[];
  summary: {
    bookCount: number;
    practicePdfCount: number;
    writingPdfCount: number;
    listeningTrackCount: number;
    pdfCount: number;
  };
  safetyNote: string;
}
