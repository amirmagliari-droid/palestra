import { esecuzioneDi } from '../esecuzione/esercizi';
import { NOMI_MUSCOLI, Omino } from '../esecuzione/Omino';
import { useStato } from '../store';
import { Foglio } from './Foglio';

/** Pannello con l'omino che esegue l'esercizio, i muscoli in rosso e i consigli. */
export function FoglioEsecuzione({ esercizioId, onChiudi }: { esercizioId: string; onChiudi: () => void }) {
  const { esercizi } = useStato();
  const e = esercizi.find((x) => x.id === esercizioId);
  const { def, generica } = esecuzioneDi(esercizioId, e?.gruppo);
  return (
    <Foglio titolo={e?.nome ?? 'Esecuzione'} onChiudi={onChiudi} alto>
      <div className="palco">
        <div className="palco-luce" />
        <Omino def={def} />
      </div>
      <div className="muscoli">
        {def.primari.map((m) => <span key={m} className="muscolo primario">{NOMI_MUSCOLI[m]}</span>)}
        {(def.secondari ?? []).map((m) => <span key={m} className="muscolo">{NOMI_MUSCOLI[m]}</span>)}
      </div>
      {generica ? (
        <p className="nota-tenue">Esercizio creato da te: in rosso i muscoli del gruppo «{e?.gruppo}». L'animazione c'è per gli esercizi di base.</p>
      ) : (
        <ol className="consigli">
          {def.consigli.map((c, i) => <li key={i} style={{ animationDelay: `${120 + i * 70}ms` }}>{c}</li>)}
        </ol>
      )}
      <p className="nota-tenue piccolo">Tempo consigliato: 1 secondo in spinta, 2 secondi in discesa. Le 2 serie allenanti vanno a cedimento o a una ripetizione dal cedimento.</p>
    </Foglio>
  );
}

/** Miniatura ferma dell'omino (per elenchi e schede). */
export function Miniatura({ esercizioId }: { esercizioId: string }) {
  const { esercizi } = useStato();
  const e = esercizi.find((x) => x.id === esercizioId);
  const { def } = esecuzioneDi(esercizioId, e?.gruppo);
  return <span className="miniatura"><Omino def={def} piccolo fermo /></span>;
}
