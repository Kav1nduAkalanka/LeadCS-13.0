import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { AREAS, BACK_OFFICE, EMPTY, EXCITEMENT, FACULTIES, FEE, FRONT_OFFICE, GENDERS, MERCH_KINDS, MERCH_PACK, NEWBIE, OBSTACLES, ROLES, UNIVERSITIES, YEARS, checkAnswers, type Answers, type Field, type Option } from '../../../shared/form.js';
import { ArrowLeft, Check } from 'lucide-react';
import { registration } from '../../../shared/registration.js';
import { CALENDAR } from '../components/CalendarButton';
import { SITE } from '../data';
import { isFinePointer, prefersReducedMotion } from '../lib/motion';
import { LINTEL, TABLET } from './carve';
import DelegateCard from './DelegateCard';
import { Chamber, GoldLeaf, Problem, Sign } from './parts';
import River from './River';
import { STEPS, openAt, stepsFor, type StepId } from './steps.js';
import Tablet from './Tablet';

const DONE = 'lead.registered';
const DRAFT = 'lead.draft';
type Draft = { answers: Answers; submission: string };
const NEWBIE_SIGNS = { Yes: ['walker'], No: ['person', 'person', 'person'] } as const;
/** Registered: the stone flares up at once and becomes the card, as soon as that is drawn (or without it, should that take too long). */
const POUR = 380;
const DRAWN_BY = 1600;
const TURN = 1500;
/** After a tap the form goes on by itself: at once, or, where several answers may be chosen, when nothing more has been tapped for a while. */
const ONE_TAP = 480;
const SEVERAL = 2600;
/** Answered by writing: only the visitor knows when they are done. */
const WRITTEN: Field[] = ['name', 'phone', 'email', 'expectations', 'clarify'];
/** form: the questions. pour: the stone turns to gold. turn: the stone becomes the card while the river fades. card: only the card's page is left. */
type Stage = 'form' | 'pour' | 'turn' | 'card';

/** The draft lives only in this browser tab, so a stranger on a shared computer does not find it. */
function openDraft(): Draft {
  const fresh = { answers: EMPTY, submission: crypto.randomUUID() };
  try {
    const kept = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null');
    return kept ? { ...fresh, ...kept, answers: { ...EMPTY, ...kept.answers } } : fresh;
  } catch {
    return fresh;
  }
}

type Result = { name: string; number: string; /** New to AIESEC, so they have to register there too. */ newbie?: boolean; /** ...and they have gone there. */ joined?: boolean };
/** Where newbies sign up for AIESEC itself, which they need to take part. */
const JOIN_AIESEC = 'https://join.aiesec.lk/uom';
type Failure = { error: string; message: string; fields?: Partial<Record<Field, string>> };

/** Remembered on this device only, so the card can be opened again. */
function openResult(): Result | null {
  try {
    return JSON.parse(localStorage.getItem(DONE) ?? 'null');
  } catch {
    return null;
  }
}

export default function Register() {
  const [result, setResult] = useState(openResult);
  const [stage, setStage] = useState<Stage>(result ? 'card' : 'form');
  /** The river stays the same one from the first question to the card. */
  const [evening, setEvening] = useState(result ? { way: 1, lit: 1 } : { way: 0, lit: 0.06 });
  const showForm = registration.open || stage !== 'form';
  /** Newbies are sent to AIESEC's own registration first, and see their card after that. */
  const owed = Boolean(result?.newbie && !result.joined);
  const keep = (r: Result | null) => {
    try {
      if (r) localStorage.setItem(DONE, JSON.stringify(r));
      else localStorage.removeItem(DONE);
    } catch {
      /* private browsing: the card is only shown now */
    }
    window.scrollTo(0, 0);
    setResult(r);
  };
  const done = (r: Result | null) => {
    keep(r);
    setStage(!r ? 'form' : prefersReducedMotion() ? 'card' : 'pour');
  };
  useEffect(() => {
    if (stage !== 'pour' && stage !== 'turn') return;
    const since = performance.now();
    const timer = setInterval(() => {
      const gone = performance.now() - since;
      if (stage === 'turn') return void (gone >= TURN && setStage('card'));
      if (gone >= DRAWN_BY || (gone >= POUR && (owed || document.querySelector('.prize.is-drawn')))) setStage('turn');
    }, 40);
    return () => clearInterval(timer);
  }, [stage, owed]);
  return (
    <div className={`evening ${stage === 'turn' || stage === 'card' ? 'evening--night' : ''}`}>
      {showForm && <River {...evening} />}
      {!showForm && <Soon />}
      {showForm && stage !== 'card' && <Voyage key="voyage" result={result} leaving={stage === 'turn'} plain={owed} onEvening={setEvening} onDone={done} />}
      {/* there from the pour on, unseen, so the card is drawn by the time it is needed */}
      {result && stage !== 'form' && owed && <JoinFirst key="join" stage={stage} onJoined={() => (keep({ ...result, joined: true }), setStage('card'))} />}
      {result && stage !== 'form' && !owed && <Welcome key="welcome" result={result} stage={stage} onAgain={() => done(null)} />}
    </div>
  );
}

/** Registration is switched off (shared/registration.js): the same river and stone, and when to come back. */
function Soon() {
  const roomy = useBeside();
  const instagram = SITE.socials.find((s) => s.label === 'Instagram')!.href;
  return (
    <Chamber title="Registration opens soon" className="nile">
      <River way={0.3} lit={0.3} />
      <div className="embark">
        <main id="main" className="asking">
          <div className="scene">
            <h1 className="title">Registration <Gold>opens soon</Gold></h1>
            <p className="scene__more">LEAD CS 13.0 is on 13 &amp; 14 February 2027. The form will open right here, so keep the two days free. We will tell you on Instagram as soon as it does.</p>
            {!roomy && <div className="scene__answer"><Tablet name="Your name" stone={LINTEL} /></div>}
          </div>
          <div className="actions">
            <a href={instagram} target="_blank" rel="noreferrer" className="hero-gold"><GoldLeaf>Follow us</GoldLeaf></a>
            {CALENDAR && <a {...CALENDAR} className="outline back">Save the dates</a>}
          </div>
        </main>
        {roomy && <Tablet name="Your name" stone={TABLET} lit={5} signs={STEPS.length} />}
      </div>
    </Chamber>
  );
}

const beside = window.matchMedia('(min-width: 1000px)');
/** Is there room for the tall tablet beside the questions? If not, a lintel stands under the name. Only one of the two is fetched. */
const useBeside = () => useSyncExternalStore((tell) => (beside.addEventListener('change', tell), () => beside.removeEventListener('change', tell)), () => beside.matches);

/** One question at a time over the evening river, and a stone the visitor's name is cut into. */
function Voyage({ result, leaving, plain, onEvening, onDone }: { result: Result | null; leaving: boolean; /** The stone does not become the card yet, it fades. */ plain: boolean; onEvening: (e: { way: number; lit: number }) => void; onDone: (r: Result) => void }) {
  const [draft, setDraft] = useState(openDraft);
  const { answers: a } = draft;
  const [at, setAt] = useState<StepId>(() => openAt(a, checkAnswers(a).errors, history.state?.step));
  const steps = stepsFor(a);
  const place = Math.max(0, steps.findIndex((s) => s.id === at));
  const way = place / (steps.length - 1);
  const roomy = useBeside();
  const lit = result ? 1 : 0.06 + way * 0.44;
  useLayoutEffect(() => onEvening({ way, lit }), [way, lit, onEvening]);
  return (
    <Chamber title="Register" className={`nile ${result ? 'nile--done' : ''} ${leaving ? 'nile--leaving' : ''} ${plain ? 'nile--plain' : ''}`}>
      <div className="embark">
        <main id="main" className="asking">
          {result ? (
            <div className="scene" role="status">
              <h2 className="title">You are <Gold>registered!</Gold></h2>
              {!roomy && <Tablet name={result.name} stone={LINTEL} gold />}
            </div>
          ) : (
            <Form draft={draft} setDraft={setDraft} at={steps[place].id} roomy={roomy} setAt={setAt} onDone={onDone} />
          )}
        </main>
        {roomy && <Tablet name={result?.name ?? a.name} stone={TABLET} lit={Math.max(place, a.name.trim() ? 1 : 0)} signs={steps.length} gold={Boolean(result)} />}
      </div>
    </Chamber>
  );
}

type FormProps = { draft: Draft; setDraft: Dispatch<SetStateAction<Draft>>; at: StepId; roomy: boolean; setAt: (id: StepId) => void; onDone: (r: Result) => void };

function Form({ draft, setDraft, at, roomy, setAt, onDone }: FormProps) {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const moving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(draft);
  latest.current = draft;
  const { answers: a } = draft;
  const steps = stepsFor(a);
  const place = steps.findIndex((s) => s.id === at);
  const last = place === steps.length - 1;
  const { fields } = steps[place];
  /** Is there nothing left to choose here? The back office is optional, but whoever has a function there is asked for the role too. */
  const complete = (answers: Answers) => {
    const found = checkAnswers(answers).errors;
    return !fields.some((f) => found[f]) && (at !== 'back' || Boolean(answers.boFunctions.length && answers.boRole));
  };
  /** Continue is only there for those who need it: who came back to a question they have answered, or who uses the keyboard. */
  const [help, setHelp] = useState({ at, on: complete(a) });
  if (help.at !== at) setHelp({ at, on: complete(a) });
  /** Counts the taps after which the form is about to go on, 0 when it is not. */
  const [soon, setSoon] = useState(0);
  const chosen = fields.some((f) => Array.isArray(a[f]) && a[f].length > 0);
  const canGoOn = help.on || chosen || at === 'back' || fields.some((f) => WRITTEN.includes(f));

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(draft));
    } catch {
      /* the form still works, it just forgets on reload */
    }
  }, [draft]);

  // the browser's own back button goes back one question, not out of the form; a reload stays where it was
  useEffect(() => {
    history.replaceState({ deep: history.state?.deep ?? 0, step: at }, '');
    const back = (e: PopStateEvent) => {
      moved.current = true;
      setErrors({});
      setFailure(null);
      const { answers } = latest.current;
      setAt(openAt(answers, checkAnswers(answers).errors, e.state?.step));
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setAt]);
  useEffect(() => {
    if (moved.current) window.scrollTo(0, 0);
    // with a mouse and keyboard the line is ready to be written on; on a phone the keyboard waits to be asked
    const line = isFinePointer() && form.current?.querySelector<HTMLElement>('.line');
    if (line || moved.current) (line || heading.current)?.focus({ preventScroll: true });
    // the picture of the golden card, so that it is there when the gold has run in
    if (last) new Image().src = '/assets/card/queen.webp';
    setSoon(0);
    return () => clearTimeout(moving.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);

  const set = <K extends Field>(field: K, value: Answers[K]) => {
    setDraft((d) => ({ ...d, answers: { ...d.answers, [field]: value } }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };
  const go = (to: StepId) => {
    moved.current = true;
    history.pushState({ step: to, deep: (history.state?.deep ?? 0) + 1 }, '');
    setAt(to);
  };
  const goBack = () => {
    clearTimeout(moving.current);
    setSoon(0);
    if (history.state?.deep) return history.back();
    // opened in the middle, with nothing of the form behind it
    moved.current = true;
    history.replaceState({ step: steps[place - 1].id, deep: 0 }, '');
    setErrors({});
    setAt(steps[place - 1].id);
  };
  const showFirst = () => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const next = () => {
    clearTimeout(moving.current);
    setSoon(0);
    const found = checkAnswers(a).errors;
    const here = Object.fromEntries(steps[place].fields.filter((f) => found[f]).map((f) => [f, found[f]]));
    setErrors(here);
    if (Object.keys(here).length) return showFirst();
    if (last) void send();
    else go(steps[place + 1].id);
  };
  const nextNow = useRef(next);
  nextNow.current = next;
  /** A tap answers, and once nothing is left to choose here it moves on. Not with the arrow keys, which pass over every answer on their way. */
  const tapped = <K extends Field>(e: React.MouseEvent, field: K, value: Answers[K]) => {
    clearTimeout(moving.current);
    setSoon(0);
    if (e.detail === 0) return setHelp({ at, on: true });
    if (!complete({ ...a, [field]: value })) return;
    const several = Array.isArray(value);
    if (several) setSoon((n) => n + 1);
    moving.current = setTimeout(() => nextNow.current(), several ? SEVERAL : ONE_TAP);
  };

  /** Takes the visitor to the first question with something to correct. */
  const correct = (found: Partial<Record<Field, string>>) => {
    const to = steps.find((s) => s.fields.some((f) => found[f]));
    if (to && to.id !== at) go(to.id);
    setErrors(found);
    // after the step has changed and taken the keyboard along
    setTimeout(showFirst, 60);
  };

  const send = async () => {
    const { errors: found, value } = checkAnswers(a);
    if (Object.keys(found).length) return correct(found);
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setFailure(null);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ answers: value, submission: draft.submission }),
      }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (res?.ok && data?.number) {
        sessionStorage.removeItem(DRAFT);
        // whoever registers next on this device starts at the first question
        history.replaceState(null, '');
        return onDone({ name: value.name, number: data.number, newbie: value.newbie === 'Yes' });
      }
      if (data?.fields) correct(data.fields);
      else
        setFailure(
          data?.message
            ? data
            : { error: 'OFFLINE', message: res ? 'Something went wrong on our side. Please try again in a moment.' : 'We could not reach the server. Check your connection and try again.' }
        );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  /* ---------- the ways to answer ---------- */

  const text = (field: 'name' | 'phone' | 'email', label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div className="written">
      <label htmlFor={field}>{label}</label>
      <div className="written__line">
        <input id={field} name={field} value={a[field]} onChange={(e) => set(field, e.target.value)} className="line" aria-required="true" aria-invalid={Boolean(errors[field])} aria-describedby={`${field}-note`} {...props} />
      </div>
      <Note id={field} error={errors[field]} hint={hint} />
    </div>
  );
  /** Enter goes on here too; Shift and Enter starts a new line. A phone's Enter key always starts a new line. */
  const long = (field: 'expectations' | 'clarify', label: string, hint?: string) => (
    <div className="written">
      <label htmlFor={field}>{label}</label>
      <div className="written__line">
        <textarea
          id={field}
          rows={2}
          maxLength={1000}
          value={a[field]}
          onChange={(e) => set(field, e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !isFinePointer()) return;
            e.preventDefault();
            next();
          }}
          className="line line--long"
          aria-required="true"
          aria-invalid={Boolean(errors[field])}
          aria-describedby={`${field}-note`}
        />
      </div>
      <Note id={field} error={errors[field]} hint={hint} />
    </div>
  );
  type Single = 'gender' | 'university' | 'year' | 'faculty' | 'newbie' | 'foFunction' | 'foRole' | 'boRole' | 'merch' | 'excitement' | 'fee' | 'obstacle';
  const radio = (field: Single, o: Option) => (
    <input
      type="radio"
      name={field}
      value={o.value}
      checked={a[field] === o.value}
      onChange={() => set(field, o.value)}
      onClick={(e) => {
        // the one role that is optional can be taken back
        const value = field === 'boRole' && a.boRole === o.value ? '' : o.value;
        if (!value) set(field, value);
        tapped(e, field, value);
      }}
      aria-invalid={Boolean(errors[field])}
    />
  );
  const single = (field: Single, options: Option[], { legend, look = '' }: { legend?: string; look?: string } = {}) => (
    <Group field={field} legend={legend} error={errors[field]}>
      <div className={`cartouches ${look}`}>
        {options.map((o) => <Cartouche key={o.value} label={o.label}>{radio(field, o)}</Cartouche>)}
      </div>
    </Group>
  );

  type Several = 'boFunctions' | 'merchKinds' | 'areas';
  const picked = (field: Several, value: string, on: boolean) => [...a[field].filter((v) => v !== value), ...(on ? [value] : [])];
  /** Any number of answers. */
  const several = (field: Several, options: Option[], { legend, look = '' }: { legend?: string; look?: string } = {}) => (
    <Group field={field} legend={legend} error={errors[field]}>
      <div className={`cartouches ${look}`}>
        {options.map((o) => (
          <Cartouche key={o.value} label={o.label}>
            <input
              type="checkbox"
              name={field}
              value={o.value}
              checked={a[field].includes(o.value)}
              onChange={(e) => set(field, picked(field, o.value, e.target.checked))}
              onClick={(e) => tapped(e, field, picked(field, o.value, e.currentTarget.checked))}
              aria-invalid={Boolean(errors[field])}
            />
          </Cartouche>
        ))}
      </div>
    </Group>
  );

  /** The question in large letters, a line beneath it, and how it is answered. */
  const scenes: Record<StepId, () => { asked: ReactNode; long?: boolean; more?: ReactNode; answer: ReactNode }> = {
    name: () => ({
      asked: <>Your journey <Gold>begins here</Gold></>,
      more: "Two days of leadership, new friendships and adventure on 13 & 14 February 2027. Registering is free. Your participation will be confirmed once your payment is verified, and we'll notify you when payments open.",
      answer: (
        <>
          {text('name', 'Can we know your name?', { autoComplete: 'name', autoCapitalize: 'words', enterKeyHint: 'next', maxLength: 80, placeholder: 'Your full name' })}
          {!roomy && <Tablet name={a.name} stone={LINTEL} />}
        </>
      ),
    }),
    gender: () => ({ asked: <>Which gender <Gold>do you belong to?</Gold></>, answer: single('gender', GENDERS) }),
    reach: () => ({
      asked: <>Where can we <Gold>reach you?</Gold></>,
      answer: (
        <>
          {text('phone', 'Can we get your WhatsApp contact?', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', enterKeyHint: 'next', placeholder: '077 123 4567', maxLength: 24 })}
          {text('email', 'Can we get your email?', { type: 'email', autoComplete: 'email', inputMode: 'email', enterKeyHint: 'next', autoCapitalize: 'none', placeholder: 'you@example.com', maxLength: 254 })}
        </>
      ),
    }),
    university: () => ({ asked: <>Which is your <Gold>university?</Gold></>, answer: single('university', UNIVERSITIES, { look: 'cartouches--long' }) }),
    year: () => ({ asked: <>Your current <Gold>year of study?</Gold></>, answer: single('year', YEARS) }),
    faculty: () => ({ asked: <>Which is your <Gold>faculty?</Gold></>, answer: single('faculty', FACULTIES) }),
    newbie: () => ({
      asked: <>Are you a newbie <Gold>to AIESEC?</Gold></>,
      answer: (
        <Group field="newbie" error={errors.newbie}>
          <div className="steles">
            {NEWBIE.map((o) => (
              <label key={o.value} className="stele">
                {radio('newbie', o)}
                <span className="stele__signs" aria-hidden="true">{NEWBIE_SIGNS[o.value as keyof typeof NEWBIE_SIGNS].map((s, i) => <Sign key={i} name={s} />)}</span>
                <span className="stele__label">{o.label}</span>
              </label>
            ))}
          </div>
        </Group>
      ),
    }),
    front: () => ({
      asked: <>Your place in the <Gold>front office</Gold></>,
      answer: (
        <>
          {single('foFunction', FRONT_OFFICE, { legend: 'Front office function', look: 'cartouches--four' })}
          {single('foRole', ROLES, { legend: 'Front office role', look: 'cartouches--four' })}
        </>
      ),
    }),
    back: () => ({
      asked: <>Your place in the <Gold>back office</Gold></>,
      more: 'Only if you have one. Choose every function that applies, then your role.',
      answer: (
        <>
          {several('boFunctions', BACK_OFFICE, { legend: 'Back office function, any that apply', look: 'cartouches--three' })}
          {single('boRole', ROLES, { legend: 'Back office role', look: 'cartouches--four' })}
        </>
      ),
    }),
    merch: () => ({ long: true, asked: <>Would you be interested in <Gold>purchasing a merch pack?</Gold></>, answer: single('merch', MERCH_PACK, { look: 'cartouches--long' }) }),
    kinds: () => ({
      long: true,
      asked: <>What kind of merch <Gold>would you like?</Gold></>,
      more: a.merch === 'No' ? 'Just in case you change your mind. Choosing here does not order anything.' : 'Choose every one you like. We go on when you stop choosing.',
      answer: several('merchKinds', MERCH_KINDS),
    }),
    excitement: () => ({
      long: true,
      asked: <>How excited are you to <Gold>join LEAD CS 13.0?</Gold></>,
      more: 'From 0, not at all, to 10, cannot wait.',
      answer: (
        <Group field="excitement" error={errors.excitement}>
          <div className="suns">
            {EXCITEMENT.map((o) => (
              <label key={o.value}>
                {radio('excitement', o)}
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </Group>
      ),
    }),
    fee: () => ({
      long: true,
      asked: <>Would you be comfortable <Gold>paying above LKR 5,000?</Gold></>,
      more: 'The delegate fee covers two days of accommodation, meals and leadership sessions. The final fee will be announced soon.',
      answer: single('fee', FEE, { look: 'cartouches--long' }),
    }),
    areas: () => ({
      long: true,
      asked: <>Which venue areas <Gold>would you prefer?</Gold></>,
      more: 'Choose every one you would like. We go on when you stop choosing.',
      answer: several('areas', AREAS, { look: 'cartouches--long' }),
    }),
    obstacle: () => ({ long: true, asked: <>What could <Gold>stop you from coming?</Gold></>, answer: single('obstacle', OBSTACLES, { look: 'cartouches--long' }) }),
    expectations: () => ({
      asked: <>What are your <Gold>expectations?</Gold></>,
      answer: long('expectations', 'What are your expectations from this conference?'),
    }),
    clarify: () => ({
      asked: <>Anything <Gold>to be clarified?</Gold></>,
      answer: (
        <>
          {long('clarify', 'Do you have anything to be clarified?', 'If not, just write "No".')}
          <div className="consent">
            <p>By registering, you agree to receive relevant LEAD CS 13.0 registration, payment and conference updates through WhatsApp and email.</p>
            <Privacy />
          </div>
        </>
      ),
    }),
  };
  const { asked, long: wordy, more, answer } = scenes[at]();
  const Heading = place === 0 ? 'h1' : 'h2';

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <div className="course" role="progressbar" aria-label="Questions" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={place + 1} style={{ '--way': place / (steps.length - 1) } as React.CSSProperties}>
        <span className="course__line" aria-hidden="true" />
        <span aria-hidden="true">{place + 1} of {steps.length}</span>
      </div>
      <div className="scene" key={at}>
        <Heading ref={heading} id="asked" tabIndex={-1} className={`title ${wordy ? 'title--long' : ''}`}>{asked}</Heading>
        {more && <p className="scene__more">{more}</p>}
        <div className="scene__answer">{answer}</div>
      </div>
      {failure && <Problem>{failure.message}</Problem>}
      <div className="actions">
        {canGoOn && (
          <span className="onward">
            <button type="submit" className="hero-gold" disabled={busy}><GoldLeaf>{last ? (busy ? 'Registering…' : 'Register') : at === 'back' && !chosen && !a.boRole ? 'I have none' : 'Continue'}</GoldLeaf></button>
            {soon > 0 && <span key={soon} aria-hidden="true" className="onward__soon" style={{ animationDuration: `${SEVERAL}ms` }} />}
          </span>
        )}
        {place > 0 && (
          <button type="button" className="outline back" disabled={busy} onClick={goBack}>
            <ArrowLeft size={19} aria-hidden="true" />
            Back
          </button>
        )}
      </div>
    </form>
  );
}

const Gold = ({ children }: { children: ReactNode }) => <span className="metal-gold">{children}</span>;

const Note = ({ id, error, hint }: { id: string; error?: string; hint?: string }) => (
  <p id={`${id}-note`} className={error ? 'wrong' : 'hint'}>{error || hint}</p>
);

/** Choices that belong together. Without a legend the heading of the step names them. */
const Group = ({ field, legend, error, children }: { field: string; legend?: string; error?: string; children: ReactNode }) => (
  <fieldset className="group" aria-labelledby={legend ? undefined : 'asked'} aria-describedby={`${field}-note`}>
    {legend && <legend>{legend}</legend>}
    {children}
    <Note id={field} error={error} />
  </fieldset>
);

/** The oval that kings' names were written in: black and gold, and all gold once chosen. */
const Cartouche = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="cartouche">
    {children}
    <span className="cartouche__body" aria-hidden="true" />
    <span className="cartouche__label">{label}</span>
  </label>
);

/** What happens to the answers, in plain words. */
function Privacy() {
  return (
    <details className="privacy">
      <summary>How we use your information</summary>
      <ul>
        <li>LEAD CS 13.0 is organized by AIESEC in University of Moratuwa. Only authorized members of its Organizing Committee can see your answers.</li>
        <li>We use them to run the conference: to contact you, plan the two days, and help you take part.</li>
        <li>We do not sell your information or use it for advertising. It is kept in our registration form on Tally.</li>
        <li>You can ask us to correct or delete your information at any time.</li>
      </ul>
    </details>
  );
}

/** The card's page. In the turn the card sets out from where the stone stood, and night has fallen over the river. */
/** For newbies, before their card: they can only take part once they have registered for AIESEC too. */
function JoinFirst({ stage, onJoined }: { stage: Stage; onJoined: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const waiting = stage === 'pour';
  useEffect(() => {
    if (!waiting) heading.current?.focus({ preventScroll: true });
  }, [waiting]);
  return (
    <Chamber title={waiting ? 'Register' : 'One more step'} className={`chamber ${waiting ? 'chamber--waiting' : stage === 'turn' ? 'chamber--arriving' : ''}`} hidden={waiting}>
      <main id={waiting ? undefined : 'main'} className="chamber__main">
        <div className="first">
          <p className="first__done"><span aria-hidden="true" className="welcome__seal"><Check size={22} strokeWidth={3.4} /></span>You are registered for LEAD CS 13.0</p>
          <h1 ref={heading} tabIndex={-1} className="title">Have you registered <Gold>for AIESEC?</Gold></h1>
          <p className="first__why">One more step, because you are new: you <b>must also be registered for AIESEC</b> to take part in LEAD CS 13.0. If you already are, you do not have to do it again.</p>
          {/* the page changes a moment later, so that the link is still there to be followed */}
          <div className="first__answers">
            <a className="hero-gold" href={JOIN_AIESEC} target="_blank" rel="noreferrer" onClick={() => setTimeout(onJoined, 600)}><GoldLeaf>No, register now</GoldLeaf></a>
            <button type="button" className="outline" onClick={onJoined}>Yes, I already have</button>
          </div>
          <p className="hint">Registering for AIESEC opens in a new tab. Come back here afterwards for your delegate card.</p>
        </div>
      </main>
    </Chamber>
  );
}

function Welcome({ result, stage, onAgain }: { result: Result; stage: Stage; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const waiting = stage === 'pour';
  /** It came out of the stone, so it does not need an entrance of its own. */
  const [fromStone] = useState(waiting);
  useEffect(() => {
    if (!waiting) heading.current?.focus({ preventScroll: true });
  }, [waiting]);
  useLayoutEffect(() => {
    if (stage !== 'turn') return;
    window.scrollTo(0, 0);
    const stone = document.querySelector('.tablet__stone')?.getBoundingClientRect();
    const card = document.querySelector<HTMLElement>('.prize__card');
    if (!stone || !card) return;
    const box = card.parentElement!.getBoundingClientRect();
    const h = card.offsetHeight;
    const from = `${stone.x + stone.width / 2 - box.x - box.width / 2}px ${stone.y + stone.height / 2 - box.y - h / 2}px`;
    const size = Math.min(1.2, Math.max(stone.width / box.width, stone.height / h) || 1);
    card.animate([{ translate: from, scale: String(size) }, { translate: from, scale: String(size), offset: 0.12 }, { translate: '0 0', scale: '1' }], { duration: TURN - 200, easing: 'cubic-bezier(0.5, 0, 0.1, 1)' });
  }, [stage]);
  const message = `I have registered for LEAD CS 13.0, 13 & 14 February 2027. Two days of leadership, adventure and unforgettable memories. Come with me: ${location.origin}/register`;
  return (
    <Chamber title={waiting ? 'Register' : 'You are registered'} className={`chamber ${waiting ? 'chamber--waiting' : stage === 'turn' ? 'chamber--arriving' : fromStone ? 'chamber--arrived' : ''}`} hidden={waiting}>
      <main id={waiting ? undefined : 'main'} className="chamber__main">
        <div className="welcome">
          <div className="welcome__done">
            <span aria-hidden="true" className="welcome__seal"><Check size={34} strokeWidth={3.2} /></span>
            <h1 ref={heading} tabIndex={-1} className="title">You are <Gold>registered!</Gold></h1>
          </div>
          <DelegateCard name={result.name} />
          <div className="welcome__words">
            <p>Next, we will tell you when payments open. Your place is confirmed once your payment has been verified.</p>
          </div>
          <div className="welcome__more">
            <div className="actions">
              <a className="outline" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Invite Your Friends</a>
              <a className="outline" href="/">Back to the kingdom</a>
            </div>
            {result.newbie && <a className="quiet" href={JOIN_AIESEC} target="_blank" rel="noreferrer">Not finished registering for AIESEC? Open it again</a>}
            <button type="button" className="quiet" onClick={onAgain}>Register someone else on this device</button>
          </div>
        </div>
      </main>
    </Chamber>
  );
}
