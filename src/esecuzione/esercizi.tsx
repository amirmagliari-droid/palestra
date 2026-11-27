// Come si esegue ogni esercizio: pose dell'omino, muscoli e consigli.
import type { Gruppo } from '../tipi';
import { somma, type P } from './motore';
import { Cavo, Disco, Linea, Manubrio, Maniglia, type Esecuzione, type Muscolo } from './Omino';

const FERRO = '#8e8e9a';

// ── Petto ──
const pancaInclinata: Esecuzione = {
  A: { anca: [112, 132], busto: 205, mano: [76, 101], gomito: [4, 40], piede: [142, 182], ginocchio: [20, -30] },
  B: { anca: [112, 132], busto: 205, mano: [76, 57], gomito: [4, 40], piede: [142, 182], ginocchio: [20, -30] },
  lineare: true,
  primari: ['pettoAlto'], secondari: ['spalle', 'tricipiti'],
  dietro: (s) => (
    <g>
      <Linea a={[76, 30]} b={[76, 176]} w={2} c={FERRO} o={0.5} />
      <Linea a={[126, 142]} b={somma(s.spalla, s.dirBusto, 22)} w={7} />
      <Linea a={[104, 142]} b={[132, 142]} w={7} />
      <Linea a={[118, 142]} b={[118, 184]} w={4} />
      <Linea a={[60, 128]} b={[60, 184]} w={4} />
    </g>
  ),
  davanti: (s) => <Disco p={s.polso} />,
  fasi: ['Spingi', 'Scendi piano'],
  consigli: [
    'Panca a 30°: più inclinata diventa un lavoro di spalle.',
    'Scapole addotte e depresse, petto alto: le spalle restano incollate alla panca.',
    'Scendi in 2 secondi fino a sfiorare la parte alta del petto, gomiti a circa 45-60° dal busto.',
    'Spingi senza staccare il bacino; fermati appena prima di bloccare i gomiti.',
  ],
};

const pancaPiana: Esecuzione = {
  A: { anca: [114, 142], busto: 180, mano: [66, 130], gomito: [0, 40], piede: [142, 182], ginocchio: [20, -30] },
  B: { anca: [114, 142], busto: 180, mano: [66, 90], gomito: [0, 40], piede: [142, 182], ginocchio: [20, -30] },
  lineare: true,
  primari: ['petto'], secondari: ['spalle', 'tricipiti'],
  dietro: () => (
    <g><Linea a={[36, 151]} b={[124, 151]} w={7} /><Linea a={[50, 151]} b={[50, 184]} w={4} /><Linea a={[112, 151]} b={[112, 184]} w={4} /></g>
  ),
  davanti: (s) => <Disco p={s.polso} />,
  fasi: ['Spingi', 'Scendi piano'],
  consigli: ['Scapole strette e petto alto.', 'Bilanciere a metà petto, gomiti a 45-60°.', 'Piedi spinti a terra, glutei sulla panca.'],
};

const croci: Esecuzione = {
  vista: 'fronte',
  A: { anca: [100, 112], busto: -90, mano: [156, 48], gomito: 1, piede: [112, 184], ginocchio: 1 },
  B: { anca: [100, 112], busto: -90, mano: [101, 116], gomito: 1, piede: [112, 184], ginocchio: 1 },
  primari: ['pettoBasso'], secondari: ['spalle'],
  dietro: (s) => (
    <g>
      <Linea a={[188, 10]} b={[188, 184]} w={3} c={FERRO} o={0.5} />
      <Linea a={[12, 10]} b={[12, 184]} w={3} c={FERRO} o={0.5} />
      <Cavo da={[184, 16]} a={s.polso} />
      <Cavo da={[16, 16]} a={s.polso2} />
    </g>
  ),
  davanti: (s) => <><Maniglia p={s.polso} /><Maniglia p={s.polso2} /></>,
  fasi: ['Abbraccia', 'Apri piano'],
  consigli: [
    'Carrucole alte: tiri dall\'alto verso il basso, così lavora la parte bassa e centrale del petto.',
    'Gomiti leggermente piegati e fermi: si muove solo la spalla, come un abbraccio.',
    'Chiudi le mani davanti all\'ombelico e strizza il petto per un secondo.',
    'In apertura senti l\'allungamento del petto senza portare le braccia dietro la schiena.',
  ],
};

const dip: Esecuzione = {
  A: { anca: [100, 98], busto: -90, mano: [101, 101], gomito: [-40, 10], piede: [86, 164], ginocchio: [-10, 40] },
  B: { anca: [96, 128], busto: -80, mano: [101, 101], gomito: [-40, 10], piede: [82, 192], ginocchio: [-10, 40] },
  lineare: true,
  primari: ['pettoBasso', 'tricipiti'], secondari: ['spalle'],
  pavimento: false,
  dietro: () => <g><Linea a={[70, 104]} b={[134, 104]} w={5} c={FERRO} /><Linea a={[78, 104]} b={[78, 196]} w={4} /><Linea a={[126, 104]} b={[126, 196]} w={4} /></g>,
  fasi: ['Scendi', 'Spingi su'],
  consigli: ['Busto un po\' in avanti per il petto, dritto per i tricipiti.', 'Scendi finché le spalle sono all\'altezza dei gomiti.', 'Per progredire aggiungi zavorra con la cintura.'],
};

const piegamenti: Esecuzione = {
  A: { anca: [84, 150], busto: -20, mano: [133, 182], gomito: [-30, -10], piede: [22, 180], ginocchio: [0, 30], punta: 60 },
  B: { anca: [84, 166], busto: -8, mano: [133, 182], gomito: [-30, -10], piede: [22, 180], ginocchio: [0, 30], punta: 60 },
  lineare: true,
  primari: ['petto'], secondari: ['tricipiti', 'spalle', 'addome'],
  fasi: ['Spingi', 'Scendi'],
  consigli: ['Corpo dritto come una tavola: glutei e addome contratti.', 'Mani poco più larghe delle spalle, gomiti a 45°.', 'Petto fino a sfiorare il pavimento.'],
};

// ── Schiena ──
const latMachine: Esecuzione = {
  A: { anca: [92, 146], busto: -96, mano: [84, 44], gomito: [-12, 40], piede: [130, 182], ginocchio: [40, -5] },
  B: { anca: [92, 146], busto: -104, mano: [94, 98], gomito: [-12, 40], piede: [130, 182], ginocchio: [40, -5] },
  lineare: true,
  primari: ['dorsali'], secondari: ['bicipiti', 'trapezio'],
  dietro: (s) => (
    <g>
      <Linea a={[70, 152]} b={[112, 152]} w={7} />
      <Linea a={[90, 152]} b={[90, 184]} w={4} />
      <Cavo da={[86, 6]} a={s.polso} />
    </g>
  ),
  davanti: (s) => <g><rect x={s.polso[0] - 9} y={s.polso[1] - 2.5} width={18} height={5} rx={2.5} fill={FERRO} /><rect x={118} y={134} width={20} height={8} rx={4} fill="#4b4b57" /></g>,
  fasi: ['Tira giù', 'Risali piano'],
  consigli: [
    'Petto in fuori e busto leggermente indietro (10-15°).',
    'Pensa a portare i gomiti verso i fianchi, non a tirare con le mani.',
    'Barra fino alla parte alta del petto; in alto lascia salire le scapole e allunga bene i dorsali.',
  ],
};

const trazioni: Esecuzione = {
  A: { anca: [100, 118], busto: -90, mano: [100, 14], gomito: [16, 40], piede: [84, 178], ginocchio: [10, 30] },
  B: { anca: [100, 80], busto: -92, mano: [100, 14], gomito: [16, 40], piede: [84, 140], ginocchio: [10, 30] },
  lineare: true,
  primari: ['dorsali'], secondari: ['bicipiti', 'trapezio', 'avambracci'],
  pavimento: false,
  dietro: () => <Linea a={[60, 12]} b={[140, 12]} w={4} c={FERRO} />,
  fasi: ['Tira su', 'Scendi controllato'],
  consigli: ['Parti da braccia distese e scapole attive.', 'Mento sopra la sbarra, petto verso la sbarra.', 'Niente slanci: per progredire usa la zavorra.'],
};

const rematorePetto: Esecuzione = {
  A: { anca: [78, 112], busto: -42, mano: [118, 134], gomito: [-30, -10], piede: [66, 182], ginocchio: [30, 20] },
  B: { anca: [78, 112], busto: -42, mano: [104, 102], gomito: [-30, -10], piede: [66, 182], ginocchio: [30, 20] },
  primari: ['dorsali', 'trapezio'], secondari: ['spallePost', 'bicipiti'],
  dietro: (s) => {
    const n: P = [-s.dirBusto[1], s.dirBusto[0]];
    const a = somma(somma(s.anca, n, 8), s.dirBusto, 12);
    const b = somma(somma(s.anca, n, 8), s.dirBusto, 46);
    return <g><Linea a={a} b={b} w={7} /><Linea a={somma(a, s.dirBusto, 14)} b={[a[0] + 10, 184]} w={4} /></g>;
  },
  davanti: (s) => <Manubrio p={s.polso} />,
  fasi: ['Tira', 'Allunga'],
  consigli: [
    'Petto appoggiato al supporto: niente slanci con la schiena, lavorano solo i muscoli giusti.',
    'Tira i gomiti indietro e verso i fianchi, stringi le scapole per un secondo.',
    'In basso lascia allungare: le scapole si aprono e senti la schiena stirarsi.',
  ],
};

const rematoreBilanciere: Esecuzione = {
  A: { anca: [88, 110], busto: -25, mano: [128, 142], gomito: [-30, -10], piede: [100, 182], ginocchio: [40, 20] },
  B: { anca: [88, 110], busto: -25, mano: [112, 118], gomito: [-30, -10], piede: [100, 182], ginocchio: [40, 20] },
  primari: ['dorsali', 'trapezio'], secondari: ['spallePost', 'bicipiti', 'lombari'],
  davanti: (s) => <Disco p={s.polso} r={10} />,
  fasi: ['Tira', 'Allunga'],
  consigli: ['Schiena dritta e busto inclinato a circa 45°.', 'Porta il bilanciere verso l\'ombelico.', 'Niente slanci con le gambe.'],
};

const pulley: Esecuzione = {
  A: { anca: [70, 150], busto: -82, mano: [128, 128], gomito: [-30, 20], piede: [128, 166], ginocchio: [20, -30], punta: -70 },
  B: { anca: [70, 150], busto: -96, mano: [100, 124], gomito: [-30, 20], piede: [128, 166], ginocchio: [20, -30], punta: -70 },
  lineare: true,
  primari: ['dorsali', 'trapezio'], secondari: ['bicipiti', 'spallePost'],
  dietro: (s) => <g><Linea a={[40, 158]} b={[150, 158]} w={6} /><Linea a={[138, 150]} b={[138, 176]} w={5} /><Cavo da={[176, 150]} a={s.polso} /></g>,
  davanti: (s) => <Maniglia p={s.polso} />,
  fasi: ['Tira', 'Allunga'],
  consigli: ['Busto quasi fermo: al massimo 10-15° avanti e indietro.', 'Maniglia verso l\'ombelico, gomiti stretti.', 'Allunga bene in avanti le braccia tra una ripetizione e l\'altra.'],
};

const stacco: Esecuzione = {
  A: { anca: [84, 138], busto: -20, mano: [106, 166], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 0] },
  B: { anca: [100, 108], busto: -92, mano: [101, 112], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 0] },
  lineare: true,
  primari: ['femorali', 'glutei', 'lombari'], secondari: ['dorsali', 'trapezio', 'quadricipiti'],
  davanti: (s) => <Disco p={s.polso} r={14} />,
  fasi: ['Su', 'Giù controllato'],
  consigli: ['Bilanciere sopra metà piede e attaccato alle gambe.', 'Schiena neutra dall\'inizio alla fine.', 'Spingi il pavimento con i piedi e chiudi con i glutei.'],
};

// ── Spalle ──
const military: Esecuzione = {
  A: { anca: [88, 146], busto: -90, mano: [100, 92], gomito: [22, 30], piede: [126, 182], ginocchio: [40, -5] },
  B: { anca: [88, 146], busto: -90, mano: [100, 44], gomito: [22, 30], piede: [126, 182], ginocchio: [40, -5] },
  lineare: true,
  primari: ['spalle'], secondari: ['spalleLaterali', 'tricipiti', 'pettoAlto'],
  dietro: () => (
    <g>
      <Linea a={[100, 22]} b={[100, 184]} w={2} c={FERRO} o={0.5} />
      <Linea a={[78, 152]} b={[110, 152]} w={7} />
      <Linea a={[78, 152]} b={[76, 86]} w={7} />
      <Linea a={[92, 152]} b={[92, 184]} w={4} />
    </g>
  ),
  davanti: (s) => <Disco p={s.polso} />,
  fasi: ['Spingi', 'Scendi piano'],
  consigli: [
    'Schienale quasi verticale (80-90°), glutei e scapole appoggiati.',
    'Bilanciere che scende fino al mento: gomiti un po\' davanti al bilanciere.',
    'Addome contratto: non inarcare la schiena per spingere di più.',
  ],
};

const lentoAvanti: Esecuzione = {
  A: { anca: [100, 108], busto: -90, mano: [110, 56], gomito: [22, 30], piede: [100, 182], ginocchio: [40, 10] },
  B: { anca: [100, 108], busto: -90, mano: [103, 6], gomito: [22, 30], piede: [100, 182], ginocchio: [40, 10] },
  lineare: true,
  primari: ['spalle'], secondari: ['spalleLaterali', 'tricipiti', 'addome'],
  davanti: (s) => <Disco p={s.polso} r={10} />,
  fasi: ['Spingi', 'Scendi piano'],
  consigli: ['Glutei e addome contratti.', 'Testa indietro mentre il bilanciere passa, poi infilala sotto.', 'Bilanciere sopra la metà del piede in alto.'],
};

const alzateLaterali: Esecuzione = {
  vista: 'fronte',
  A: { anca: [100, 110], busto: -90, mano: [118, 112], gomito: -1, piede: [110, 184], ginocchio: 1 },
  B: { anca: [100, 110], busto: -90, mano: [164, 66], gomito: -1, piede: [110, 184], ginocchio: 1 },
  primari: ['spalleLaterali'], secondari: ['trapezio'],
  davanti: (s) => <><Manubrio p={s.polso} verticale /><Manubrio p={s.polso2} verticale /></>,
  fasi: ['Su ai lati', 'Scendi piano'],
  consigli: [
    'Gomiti appena piegati: guidano i gomiti, non le mani.',
    'Sali fino all\'altezza delle spalle, non oltre: oltre lavora il trapezio.',
    'Busto leggermente in avanti e mignolo poco più alto del pollice.',
    'Scendi in 2-3 secondi: la discesa conta quanto la salita.',
  ],
};

const facePull: Esecuzione = {
  A: { anca: [96, 108], busto: -90, mano: [148, 60], gomito: [10, -30], piede: [96, 182], ginocchio: [40, 10] },
  B: { anca: [96, 108], busto: -92, mano: [110, 46], gomito: [10, -30], piede: [96, 182], ginocchio: [40, 10] },
  lineare: true,
  primari: ['spallePost', 'trapezio'], secondari: ['spalleLaterali'],
  dietro: (s) => <Cavo da={[180, 52]} a={s.polso} />,
  fasi: ['Tira al viso', 'Allunga'],
  consigli: ['Corda all\'altezza del viso.', 'Tira verso la fronte aprendo le mani ai lati della testa.', 'Gomiti alti, all\'altezza delle spalle.'],
};

const alzatePosteriori: Esecuzione = {
  A: { anca: [88, 110], busto: -22, mano: [134, 150], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 20] },
  B: { anca: [88, 110], busto: -22, mano: [124, 96], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 20] },
  primari: ['spallePost'], secondari: ['trapezio'],
  davanti: (s) => <Manubrio p={s.polso} verticale />,
  fasi: ['Apri', 'Scendi'],
  consigli: ['Busto quasi parallelo al pavimento.', 'Apri le braccia ai lati come ali, gomiti morbidi.', 'Peso leggero e movimento lento.'],
};

// ── Braccia ──
const curl = (martello: boolean): Esecuzione => ({
  A: { anca: [100, 108], busto: -90, mano: [103, 111], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 10] },
  B: { anca: [100, 108], busto: -90, mano: [111, 64], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 10] },
  primari: martello ? ['avambracci', 'bicipiti'] : ['bicipiti'], secondari: martello ? [] : ['avambracci'],
  davanti: (s) => <Manubrio p={s.polso} verticale={martello} />,
  fasi: ['Su', 'Scendi piano'],
  consigli: martello ? [
    'Presa neutra (pollice in alto) per tutto il movimento.',
    'Gomiti fermi ai fianchi: si muove solo l\'avambraccio.',
    'Lavora molto il brachiale e l\'avambraccio: braccio più spesso visto di lato.',
  ] : [
    'Gomiti fermi ai fianchi, niente slanci con la schiena.',
    'Ruota il palmo verso l\'alto mentre sali (supinazione): il bicipite lavora di più.',
    'In basso distendi bene il braccio: l\'allungamento conta per la crescita.',
  ],
});

const pushdown = (corda: boolean): Esecuzione => ({
  A: { anca: [96, 108], busto: -84, mano: [120, 80], gomito: [-4, 40], piede: [98, 182], ginocchio: [40, 10] },
  B: { anca: [96, 108], busto: -84, mano: [106, 111], gomito: [-4, 40], piede: [98, 182], ginocchio: [40, 10] },
  primari: ['tricipiti'],
  dietro: (s) => <g><Linea a={[156, 8]} b={[156, 184]} w={3} c={FERRO} o={0.5} /><Cavo da={[150, 14]} a={s.polso} /></g>,
  davanti: (s) => corda
    ? <g stroke={FERRO} strokeWidth={2.2} strokeLinecap="round"><line x1={s.polso[0]} y1={s.polso[1]} x2={s.polso[0] - 3} y2={s.polso[1] + 6} /><line x1={s.polso[0]} y1={s.polso[1]} x2={s.polso[0] + 3} y2={s.polso[1] + 6} /></g>
    : <rect x={s.polso[0] - 8} y={s.polso[1] - 2} width={16} height={4} rx={2} fill={FERRO} />,
  fasi: ['Spingi giù', 'Risali piano'],
  consigli: corda ? [
    'Gomiti incollati ai fianchi.',
    'In basso apri la corda verso l\'esterno e stringi il tricipite.',
    'Risali fin quando l\'avambraccio supera l\'orizzontale.',
  ] : [
    'Gomiti incollati ai fianchi, busto un poco in avanti.',
    'Con la barra puoi caricare di più: buono per le serie pesanti.',
    'Distendi completamente e controlla la risalita.',
  ],
});

const estensioniTesta: Esecuzione = {
  A: { anca: [98, 108], busto: -66, mano: [109, 48], gomito: [30, -40], piede: [124, 182], piede2: [72, 182], ginocchio: [40, 10], ginocchio2: [20, 30] },
  B: { anca: [98, 108], busto: -66, mano: [146, 14], gomito: [30, -40], piede: [124, 182], piede2: [72, 182], ginocchio: [40, 10], ginocchio2: [20, 30] },
  primari: ['tricipiti'],
  dietro: (s) => <g><Linea a={[22, 8]} b={[22, 184]} w={3} c={FERRO} o={0.5} /><Cavo da={[26, 40]} a={s.polso} /></g>,
  davanti: (s) => <Maniglia p={s.polso} />,
  fasi: ['Distendi', 'Torna dietro piano'],
  consigli: [
    'Di spalle al cavo, un piede avanti, busto inclinato.',
    'Gomiti in alto vicino alla testa e fermi.',
    'Allunga bene dietro la testa: col braccio sopra la testa il capo lungo del tricipite si allunga e cresce di più.',
  ],
};

const frenchPress: Esecuzione = {
  A: { anca: [114, 142], busto: 180, mano: [42, 124], gomito: [4, -40], piede: [142, 182], ginocchio: [20, -30] },
  B: { anca: [114, 142], busto: 180, mano: [62, 90], gomito: [4, -40], piede: [142, 182], ginocchio: [20, -30] },
  primari: ['tricipiti'],
  dietro: () => <g><Linea a={[36, 151]} b={[124, 151]} w={7} /><Linea a={[50, 151]} b={[50, 184]} w={4} /><Linea a={[112, 151]} b={[112, 184]} w={4} /></g>,
  davanti: (s) => <Disco p={s.polso} r={9} />,
  fasi: ['Distendi', 'Scendi dietro'],
  consigli: ['Gomiti fermi e rivolti al soffitto.', 'Bilanciere verso la fronte o dietro la testa.', 'Sali senza bloccare di colpo i gomiti.'],
};

// ── Gambe ──
const hackSquat: Esecuzione = {
  A: { anca: [100, 106], busto: -80, mano: [114, 54], gomito: [10, 30], piede: [108, 180], ginocchio: [40, 10] },
  B: { anca: [80, 144], busto: -62, mano: [111, 96], gomito: [10, 30], piede: [108, 180], ginocchio: [40, 10] },
  lineare: true,
  primari: ['quadricipiti'], secondari: ['glutei'],
  dietro: (s) => {
    const n: P = [s.dirBusto[1], -s.dirBusto[0]];
    return <g>
      <Linea a={[40, 184]} b={[118, 30]} w={3} c={FERRO} o={0.45} />
      <Linea a={somma(somma(s.anca, n, 8), s.dirBusto, -6)} b={somma(somma(s.anca, n, 8), s.dirBusto, 54)} w={7} />
      <Linea a={[92, 182]} b={[130, 176]} w={5} />
    </g>;
  },
  fasi: ['Spingi', 'Scendi'],
  consigli: [
    'Schiena e testa appoggiate allo schienale per tutto il movimento.',
    'Piedi a metà pedana, larghezza spalle: più bassi = più quadricipiti.',
    'Scendi profondo (cosce almeno parallele) in 2 secondi, poi spingi forte.',
  ],
};

const squat: Esecuzione = {
  A: { anca: [100, 106], busto: -84, mano: [96, 62], gomito: [-5, 30], piede: [104, 182], ginocchio: [40, 10] },
  B: { anca: [80, 142], busto: -50, mano: [104, 110], gomito: [-5, 30], piede: [104, 182], ginocchio: [40, 10] },
  lineare: true,
  primari: ['quadricipiti', 'glutei'], secondari: ['lombari', 'femorali'],
  davanti: (s) => <Disco p={somma(somma(s.spalla, [s.dirBusto[1], -s.dirBusto[0]], 9), s.dirBusto, -3)} r={12} />,
  fasi: ['Su', 'Giù'],
  consigli: ['Piedi larghezza spalle, punte un po\' aperte.', 'Ginocchia nella direzione delle punte.', 'Scendi almeno con le cosce parallele, schiena neutra.'],
};

const pressa: Esecuzione = {
  A: { anca: [70, 150], busto: 215, mano: [80, 158], gomito: [10, 30], piede: [124, 100], ginocchio: [-20, -40], punta: -45 },
  B: { anca: [70, 150], busto: 215, mano: [80, 158], gomito: [10, 30], piede: [100, 124], ginocchio: [-20, -40], punta: -45 },
  primari: ['quadricipiti', 'glutei'], secondari: ['femorali'],
  dietro: (s) => (
    <g>
      <Linea a={[92, 184]} b={[176, 100]} w={3} c={FERRO} o={0.45} />
      <Linea a={[80, 158]} b={[24, 120]} w={7} />
      <Linea a={[60, 158]} b={[60, 184]} w={4} />
      <Linea a={somma(s.caviglia, [-1, 1], -10)} b={somma(s.caviglia, [-1, 1], 16)} w={6} c="#5a5a66" />
    </g>
  ),
  fasi: ['Spingi', 'Scendi'],
  consigli: ['Schiena e bacino sempre appoggiati: se il bacino si stacca hai sceso troppo.', 'Piedi larghezza spalle a metà pedana.', 'Non bloccare le ginocchia in alto.'],
};

const stacoRumeno: Esecuzione = {
  A: { anca: [100, 107], busto: -90, mano: [101, 111], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 10] },
  B: { anca: [86, 111], busto: -30, mano: [108, 128], gomito: [0, 40], piede: [100, 182], ginocchio: [40, 10] },
  lineare: true,
  primari: ['femorali', 'glutei'], secondari: ['lombari', 'avambracci'],
  davanti: (s) => <Disco p={s.polso} r={12} />,
  fasi: ['Su con i glutei', 'Bacino indietro'],
  consigli: [
    'Ginocchia appena piegate e ferme: si muove il bacino, che va indietro.',
    'Bilanciere che scivola lungo le cosce, schiena dritta.',
    'Scendi finché senti tirare forte i femorali (di solito sotto le ginocchia).',
    'Risali spingendo il bacino in avanti e stringendo i glutei.',
  ],
};

const legCurlSeduto: Esecuzione = {
  A: { anca: [88, 128], busto: -100, mano: [100, 126], gomito: [10, 30], piede: [161, 136], ginocchio: [60, -10] },
  B: { anca: [88, 128], busto: -100, mano: [100, 126], gomito: [10, 30], piede: [113, 160], ginocchio: [60, -10] },
  primari: ['femorali'], secondari: ['polpacci'],
  dietro: () => <g><Linea a={[74, 137]} b={[128, 137]} w={7} /><Linea a={[72, 137]} b={[64, 82]} w={7} /><Linea a={[98, 137]} b={[98, 184]} w={4} /></g>,
  davanti: (s) => <g><rect x={s.ginocchio[0] - 14} y={s.ginocchio[1] - 13} width={20} height={7} rx={3.5} fill="#5a5a66" /><circle cx={s.caviglia[0] + 2} cy={s.caviglia[1] + 6} r={5} fill="#5a5a66" /></g>,
  fasi: ['Piega', 'Distendi piano'],
  consigli: [
    'Meglio seduto che sdraiato: da seduto i femorali sono più allungati e crescono di più.',
    'Cuscino appena sopra le ginocchia, ben stretto.',
    'Porta i talloni sotto la seduta e torna fino quasi a gamba tesa.',
  ],
};

const legExtension: Esecuzione = {
  A: { anca: [88, 128], busto: -96, mano: [100, 126], gomito: [10, 30], piede: [122, 162], ginocchio: [60, -10] },
  B: { anca: [88, 128], busto: -96, mano: [100, 126], gomito: [10, 30], piede: [162, 122], ginocchio: [60, -10] },
  primari: ['quadricipiti'],
  dietro: () => <g><Linea a={[74, 137]} b={[128, 137]} w={7} /><Linea a={[72, 137]} b={[68, 82]} w={7} /><Linea a={[98, 137]} b={[98, 184]} w={4} /></g>,
  davanti: (s) => <circle cx={s.caviglia[0] + 5} cy={s.caviglia[1] - 4} r={5} fill="#5a5a66" />,
  fasi: ['Distendi', 'Torna piano'],
  consigli: ['Ginocchio allineato al perno della macchina.', 'Distendi completamente e stringi un secondo.', 'Torna fino a 90° o oltre: la parte bassa del movimento è la più utile.'],
};

const calfInPiedi: Esecuzione = {
  A: { anca: [101, 106], busto: -90, mano: [94, 60], gomito: [-6, 30], piede: [101, 180], ginocchio: [40, 10], punta: -22 },
  B: { anca: [103, 95], busto: -90, mano: [96, 49], gomito: [-6, 30], piede: [103, 169], ginocchio: [40, 10], punta: 40 },
  lineare: true,
  primari: ['polpacci'],
  dietro: () => <rect x={108} y={176} width={34} height={8} rx={2} fill="#4b4b57" />,
  davanti: (s) => <Disco p={somma(s.spalla, [s.dirBusto[1], -s.dirBusto[0]], 4)} r={11} />,
  fasi: ['Su sulle punte', 'Giù in allungamento'],
  consigli: ['Punte sul bordo dello step.', 'In basso fermati 1-2 secondi in allungamento completo.', 'Sali più in alto che puoi, ginocchia ferme.'],
};

const calfSeduto: Esecuzione = {
  A: { anca: [90, 132], busto: -92, mano: [118, 126], gomito: [10, 30], piede: [129, 172], ginocchio: [60, -10], punta: -20 },
  B: { anca: [90, 132], busto: -92, mano: [118, 126], gomito: [10, 30], piede: [131, 161], ginocchio: [60, -10], punta: 38 },
  primari: ['polpacci'],
  dietro: () => <g><Linea a={[74, 141]} b={[124, 141]} w={7} /><rect x={134} y={168} width={20} height={16} rx={2} fill="#4b4b57" /></g>,
  davanti: (s) => <rect x={s.ginocchio[0] - 10} y={s.ginocchio[1] - 11} width={22} height={7} rx={3.5} fill="#5a5a66" />,
  fasi: ['Su', 'Giù in allungamento'],
  consigli: ['Lavora soprattutto il soleo (polpaccio profondo).', 'Fermati in basso in allungamento.', 'Serie da 10-15 ripetizioni.'],
};

const bulgaro: Esecuzione = {
  A: { anca: [96, 110], busto: -86, mano: [101, 113], gomito: 1, piede: [118, 182], piede2: [50, 148], ginocchio: [40, 10], ginocchio2: [0, 40], punta2: 160 },
  B: { anca: [90, 140], busto: -80, mano: [96, 143], gomito: 1, piede: [118, 182], piede2: [50, 148], ginocchio: [40, 10], ginocchio2: [0, 40], punta2: 160 },
  primari: ['quadricipiti', 'glutei'], secondari: ['femorali'],
  dietro: () => <g><Linea a={[30, 152]} b={[66, 152]} w={7} /><Linea a={[36, 152]} b={[36, 184]} w={4} /><Linea a={[60, 152]} b={[60, 184]} w={4} /></g>,
  davanti: (s) => <Manubrio p={s.polso} verticale />,
  fasi: ['Su', 'Giù'],
  consigli: ['Piede dietro sulla panca, quello davanti abbastanza lontano.', 'Scendi dritto finché il ginocchio dietro quasi tocca terra.', 'Busto un po\' in avanti = più glutei.'],
};

const affondi: Esecuzione = {
  A: { anca: [96, 108], busto: -88, mano: [100, 111], gomito: 1, piede: [124, 182], piede2: [62, 182], ginocchio: [40, 10], ginocchio2: [0, 40], punta2: 30 },
  B: { anca: [92, 138], busto: -86, mano: [96, 141], gomito: 1, piede: [124, 182], piede2: [62, 182], ginocchio: [40, 10], ginocchio2: [0, 40], punta2: 30 },
  primari: ['quadricipiti', 'glutei'], secondari: ['femorali'],
  davanti: (s) => <Manubrio p={s.polso} verticale />,
  fasi: ['Su', 'Giù'],
  consigli: ['Passo lungo abbastanza da avere 90° nelle due ginocchia.', 'Busto dritto.', 'Spingi sul tallone della gamba davanti.'],
};

const hipThrust: Esecuzione = {
  A: { anca: [90, 160], busto: -140, mano: [88, 152], gomito: 1, piede: [128, 182], ginocchio: [20, -30] },
  B: { anca: [94, 128], busto: 180, mano: [92, 120], gomito: 1, piede: [128, 182], ginocchio: [20, -30] },
  primari: ['glutei'], secondari: ['femorali', 'quadricipiti'],
  dietro: () => <g><rect x={24} y={128} width={30} height={10} rx={3} fill="#4b4b57" /><Linea a={[38, 138]} b={[38, 184]} w={4} /></g>,
  davanti: (s) => <Disco p={[s.anca[0], s.anca[1] - 10]} r={12} />,
  fasi: ['Su', 'Giù'],
  consigli: ['Parte alta della schiena sul bordo della panca.', 'Mento verso il petto, spingi coi talloni.', 'In alto busto e cosce in linea: stringi i glutei 1 secondo.'],
};

// ── Addome ──
const crunchCavi: Esecuzione = {
  A: { anca: [95, 142], busto: -82, mano: [112, 78], gomito: [24, 20], piede: [59, 180], ginocchio: [10, 40], punta: 180 },
  B: { anca: [95, 142], busto: -4, mano: [156, 126], gomito: [10, 40], piede: [59, 180], ginocchio: [10, 40], punta: 180 },
  primari: ['addome'],
  dietro: (s) => <g><Linea a={[36, 4]} b={[36, 184]} w={3} c={FERRO} o={0.5} /><Cavo da={[40, 10]} a={s.polso} /></g>,
  fasi: ['Arrotola', 'Torna su'],
  consigli: ['In ginocchio, corda ai lati della testa.', 'Arrotola la schiena portando i gomiti verso le cosce: il bacino resta fermo.', 'Espira forte mentre chiudi.'],
};

const crunch: Esecuzione = {
  A: { anca: [104, 172], busto: 182, mano: [50, 168], gomito: [10, -20], piede: [134, 180], ginocchio: [10, -40] },
  B: { anca: [104, 172], busto: 214, mano: [64, 138], gomito: [10, -20], piede: [134, 180], ginocchio: [10, -40] },
  primari: ['addome'],
  fasi: ['Su', 'Giù'],
  consigli: ['Bassa schiena a terra.', 'Stacca solo le spalle, arrotolando.', 'Espira salendo.'],
};

const legRaise: Esecuzione = {
  A: { anca: [100, 116], busto: -90, mano: [100, 12], gomito: [10, 30], piede: [102, 190], ginocchio: [40, 0] },
  B: { anca: [104, 112], busto: -94, mano: [100, 12], gomito: [10, 30], piede: [174, 110], ginocchio: [40, 0] },
  lineare: true,
  primari: ['addome'],
  pavimento: false,
  dietro: () => <Linea a={[60, 10]} b={[140, 10]} w={4} c={FERRO} />,
  fasi: ['Su', 'Giù piano'],
  consigli: ['Appeso, spalle attive.', 'Porta su le gambe arrotolando il bacino, non solo le cosce.', 'Niente dondolio: scendi lento.'],
};

const plank: Esecuzione = {
  A: { anca: [86, 158], busto: -10, mano: [160, 181], gomito: [0, 40], piede: [26, 180], ginocchio: [0, 30], punta: 60 },
  B: { anca: [86, 156], busto: -11, mano: [160, 181], gomito: [0, 40], piede: [26, 180], ginocchio: [0, 30], punta: 60 },
  lineare: true,
  primari: ['addome'], secondari: ['spalle', 'glutei'],
  statico: true,
  consigli: ['Gomiti sotto le spalle.', 'Corpo dritto: niente bacino alto o basso.', 'Stringi glutei e addome e respira.'],
};

// ── Cardio ──
const camminata: Esecuzione = {
  A: { anca: [100, 108], busto: -88, mano: [114, 104], mano2: [86, 106], gomito: [-10, 30], piede: [118, 182], piede2: [82, 180], ginocchio: [40, 10], punta: -10, punta2: 30 },
  B: { anca: [100, 108], busto: -88, mano: [86, 106], mano2: [114, 104], gomito: [-10, 30], piede: [82, 180], piede2: [118, 182], ginocchio: [40, 10], punta: 30, punta2: -10 },
  primari: ['quadricipiti', 'polpacci'], secondari: ['glutei'],
  dietro: () => <rect x={50} y={184} width={110} height={6} rx={3} fill="#4b4b57" />,
  consigli: ['Passo regolare.', 'Respira con il naso se riesci: zona aerobica.'],
};

const ESECUZIONI: Record<string, Esecuzione> = {
  'panca-inclinata-mp': pancaInclinata,
  'panca-inclinata-manubri': pancaInclinata,
  'panca-piana': pancaPiana,
  'panca-manubri': pancaPiana,
  'chest-press': pancaPiana,
  'croci-cavi': croci,
  dip, piegamenti,
  'lat-machine': latMachine,
  trazioni,
  'rematore-petto-appoggio': rematorePetto,
  'rematore-bilanciere': rematoreBilanciere,
  'rematore-manubrio': rematoreBilanciere,
  pulley,
  stacco,
  'military-mp': military,
  'shoulder-press-manubri': military,
  'lento-avanti': lentoAvanti,
  'alzate-laterali': alzateLaterali,
  'face-pull': facePull,
  'alzate-posteriori': alzatePosteriori,
  'curl-manubri': curl(false),
  'curl-bilanciere': curl(false),
  'curl-cavi': curl(false),
  'curl-martello': curl(true),
  pushdown: pushdown(false),
  'pushdown-corda': pushdown(true),
  'estensioni-testa': estensioniTesta,
  'french-press': frenchPress,
  'hack-squat': hackSquat,
  squat,
  pressa,
  affondi,
  bulgarian: bulgaro,
  'leg-extension': legExtension,
  'leg-curl': legCurlSeduto,
  'leg-curl-seduto': legCurlSeduto,
  'stacco-rumeno': stacoRumeno,
  calf: calfInPiedi,
  'calf-seduto': calfSeduto,
  'hip-thrust': hipThrust,
  abductor: hipThrust,
  crunch,
  'crunch-cavi': crunchCavi,
  plank,
  'leg-raise': legRaise,
  'tapis-roulant': camminata,
  cyclette: camminata,
};

const PER_GRUPPO: Record<Gruppo, Muscolo[]> = {
  Petto: ['petto'], Schiena: ['dorsali'], Spalle: ['spalleLaterali', 'spalle'], Bicipiti: ['bicipiti'],
  Tricipiti: ['tricipiti'], Gambe: ['quadricipiti', 'femorali'], Glutei: ['glutei'], Addome: ['addome'],
  Cardio: ['quadricipiti', 'polpacci'], Altro: [],
};

/** Esecuzione di un esercizio; per quelli creati da te mostra l'omino fermo con i muscoli del gruppo. */
export function esecuzioneDi(id: string, gruppo?: Gruppo): { def: Esecuzione; generica: boolean } {
  const def = ESECUZIONI[id];
  if (def) return { def, generica: false };
  const fermo = { anca: [100, 108] as P, busto: -90, mano: [101, 111] as P, piede: [100, 182] as P };
  return {
    generica: true,
    def: { A: fermo, B: fermo, primari: PER_GRUPPO[gruppo ?? 'Altro'], statico: true, consigli: [] },
  };
}

export const TUTTE_LE_ESECUZIONI = ESECUZIONI;
