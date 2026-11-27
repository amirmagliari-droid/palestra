const PERCORSI: Record<string, string> = {
  oggi: 'M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  schede: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  progressi: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  corpo: 'M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM5 9l7 1.5L19 9M12 10.5V15m0 0-3 7m3-7 3 7',
  impostazioni: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
  piu: 'M12 5v14M5 12h14',
  spunta: 'm5 12.5 4.5 4.5L19 7.5',
  chiudi: 'M6 6l12 12M18 6 6 18',
  cestino: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  su: 'm6 15 6-6 6 6',
  giu: 'm6 9 6 6 6-6',
  destra: 'm9 6 6 6-6 6',
  sinistra: 'm15 6-6 6 6 6',
  play: 'M7 5v14l11-7z',
  orologio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
  altro: 'M5 12h.01M12 12h.01M19 12h.01',
  cerca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4',
  trofeo: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
  foto: 'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  scarica: 'M12 4v11m0 0-4-4m4 4 4-4M5 20h14',
  carica: 'M12 16V5m0 0-4 4m4-4 4 4M5 20h14',
  fiamma: 'M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7Z',
  matita: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  ripeti: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15m0 5v-5h5',
};

export function Icona({ nome, dim = 22, spessore = 2 }: { nome: keyof typeof PERCORSI | string; dim?: number; spessore?: number }) {
  return (
    <svg width={dim} height={dim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={spessore}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PERCORSI[nome]} />
    </svg>
  );
}
