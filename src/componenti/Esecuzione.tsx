import { esecuzioneDi } from '../esecuzione/esercizi';
import { NOMI_MUSCOLI, Omino } from '../esecuzione/Omino';
import { useStato } from '../store';
import { ultimaVolta } from '../analisi';
import { kg, quantoFa } from '../util';
import { Foglio } from './Foglio';

/** Pannello con l'omino che esegue l'esercizio, i muscoli in rosso e i consigli. */
export function FoglioEsecuzione({ esercizioId, onChiudi }: { esercizioId: string; onChiudi: () => void }) {
  const { esercizi, schede, allenamenti } = useStato();
  const e = esercizi.find((x) => x.id === esercizioId);
  const { def, generica } = esecuzioneDi(esercizioId, e?.gruppo);
  const voceScheda = schede.flatMap((s) => s.voci).find((v) => v.esercizioId === esercizioId && v.kg != null);
  const prima = ultimaVolta(esercizioId, allenamenti);
  const carico = prima?.serie[0]?.kg ?? voceScheda?.kg;
  const perLato = /per lato/.test(voceScheda?.nota ?? '');
  return (
    <Foglio titolo={e?.nome ?? 'Esecuzione'} onChiudi={onChiudi} alto>
      <div className="palco">
        <div className="palco-luce" />
        <Omino def={def} />
      </div>
      {(carico != null || prima) && (
        <div className="carico-esecuzione">
          <div><small>Il tuo carico</small><strong className="accento">{carico != null ? `${kg(carico)} kg` : '—'}</strong><span>{perLato ? 'per lato' : voceScheda ? `${voceScheda.serie} × ${voceScheda.ripetizioni}` : ''}</span></div>
          <div><small>Ultima volta</small><strong>{prima ? prima.serie.map((x) => `${kg(x.kg ?? 0)}×${x.reps}`).join(' · ') : '—'}</strong><span>{prima ? quantoFa(prima.data) : 'ancora nessuna serie'}</span></div>
        </div>
      )}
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
  return <span className="miniatura"><Omino def={def} piccolo fermo inquadra="14 14 172 172" /></span>;
}
