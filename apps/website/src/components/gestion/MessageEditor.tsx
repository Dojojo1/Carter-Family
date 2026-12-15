'use client';

import { useMemo, useRef, useState } from 'react';
import { Field } from '@/components/gestion/bits';
import { inputClass, textareaClass } from '@/components/gestion/styles';
import {
  AGENDA_BODY_MAX,
  AGENDA_MESSAGE_DEFAULTS,
  AGENDA_PLACEHOLDERS,
  AGENDA_TITLE_MAX,
  colorNumber,
  type Placeholder,
  previewTime,
  renderAgendaMessage,
} from '@/utils/agenda-message';
import { cn } from '@/utils/cn';
import {
  renderWarning,
  SAMPLE_WARNING,
  WARNING_DEFAULTS,
  WARNING_PLACEHOLDERS,
} from '@/utils/warning-message';
import {
  REPORT_DEFAULTS,
  REPORT_PLACEHOLDERS,
  renderReport,
  SAMPLE_REPORT,
} from '@/utils/weekly-report';

const DEFAULTS = { ...AGENDA_MESSAGE_DEFAULTS, ...REPORT_DEFAULTS, ...WARNING_DEFAULTS };
type MessageKey = keyof typeof DEFAULTS;
export type MessageValues = Record<MessageKey, string>;
type Values = Record<MessageKey, string>;
type TemplateKey = Exclude<MessageKey, 'agendaColor' | 'reportHour'>;

interface Block {
  id: 'announce' | 'reminder' | 'report' | 'warning';
  group: string;
  heading: string;
  when: string;
  title: TemplateKey;
  body: TemplateKey;
  words: readonly Placeholder[];
  /** Mentionné au-dessus du message : le rôle famille, le membre averti, ou personne. */
  mention: 'role' | 'member' | null;
}

const BLOCKS: Block[] = [
  {
    id: 'announce',
    group: 'Agenda',
    heading: 'Annonce',
    when: 'Postée dans le salon de l’agenda dès qu’un événement famille est créé.',
    title: 'agendaAnnounceTitle',
    body: 'agendaAnnounceBody',
    words: AGENDA_PLACEHOLDERS,
    mention: 'role',
  },
  {
    id: 'reminder',
    group: 'Agenda',
    heading: 'Rappel',
    when: 'Posté au délai choisi sur l’événement. Un événement perso est rappelé en privé, sans mention.',
    title: 'agendaReminderTitle',
    body: 'agendaReminderBody',
    words: AGENDA_PLACEHOLDERS,
    mention: 'role',
  },
  {
    id: 'report',
    group: 'Bilan du dimanche',
    heading: 'Bilan',
    when: 'Posté chaque dimanche dans le salon des annonces, sans mention. Chiffres de « La semaine », de la compta et des alertes de stock.',
    title: 'reportTitle',
    body: 'reportBody',
    words: REPORT_PLACEHOLDERS,
    mention: null,
  },
  {
    id: 'warning',
    group: 'Avertissements',
    heading: 'Avertissement',
    when: 'Posté dès qu’un avertissement est donné (à la main ou à la clôture de la semaine), dans le salon perso du membre, qui est mentionné ; sans salon perso trouvé, en message privé.',
    title: 'warningTitle',
    body: 'warningBody',
    words: WARNING_PLACEHOLDERS,
    mention: 'member',
  },
];

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const linkClass =
  'text-[0.7rem] uppercase tracking-[0.18em] text-mute underline decoration-line underline-offset-[6px] transition-[color] duration-150 hover:text-ink';

/** Événement d'exemple de l'aperçu : demain à 21 h, à l'heure de Paris. */
function sampleEvent(creator: string) {
  const now = new Date();
  const start = new Date(now.getTime() + 24 * 3600_000);
  const parisHour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(start)
      .find((part) => part.type === 'hour')?.value ?? 21,
  );
  start.setTime(start.getTime() + (21 - parisHour) * 3600_000);
  start.setMinutes(0, 0, 0);
  return {
    now,
    input: {
      title: 'Réunion au QG',
      description: 'Ramenez vos armes, point sur le stock.',
      startsAt: start,
      repeatWeekly: false,
      creator,
    },
  };
}

/** Rendu Discord en thème sombre (couleurs de Discord, pas de la gestion). */
function DiscordPreview({
  message,
  color,
  mention,
}: {
  message: { title: string; description: string };
  color: string;
  mention: { name: string; color: string } | null;
}) {
  return (
    <figure>
      <figcaption className="mb-2 text-[0.7rem] uppercase tracking-[0.18em] text-mute">
        Aperçu sur Discord
      </figcaption>
      <div className="rounded-[0.5rem] bg-[#313338] p-4 font-sans text-[0.94rem] leading-[1.375] text-[#dbdee1] [text-shadow:none]">
        {mention && (
          <p className="mb-1.5">
            <span
              className="rounded-[3px] px-0.5 font-medium"
              style={{ color: mention.color, backgroundColor: `${mention.color}26` }}
            >
              @{mention.name}
            </span>
          </p>
        )}
        <div
          className="max-w-[26rem] rounded-[4px] border-l-4 bg-[#2b2d31] py-3 pl-3 pr-4"
          style={{ borderLeftColor: color }}
        >
          <p className="font-semibold text-[#f2f3f5]">{message.title}</p>
          {message.description && (
            <p className="mt-1.5 whitespace-pre-line text-[0.875rem]">
              {/* Le gras Discord (**texte**) est montré en gras dans l'aperçu. */}
              {message.description.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
                part.startsWith('**') && part.endsWith('**') ? (
                  <strong key={i} className="font-semibold text-[#f2f3f5]">
                    {part.slice(2, -2)}
                  </strong>
                ) : (
                  part
                ),
              )}
            </p>
          )}
        </div>
      </div>
    </figure>
  );
}

/**
 * Modèles des messages que le bot poste (Réglages) : agenda et bilan du dimanche. Champs, mots à
 * insérer et aperçu fidèle au rendu Discord ; les champs portent les noms des réglages et le
 * formulaire parent les enregistre.
 */
export function MessageEditor({
  initial,
  creator,
  role,
}: {
  initial: Values;
  creator: string;
  /** Rôle mentionné dans les messages famille, s'il est connu. */
  role: { name: string; color: number } | null;
}) {
  const [values, setValues] = useState(initial);
  const lastField = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const sample = useMemo(() => sampleEvent(creator), [creator]);
  const write = useMemo(() => previewTime(sample.now), [sample]);

  const set = (key: MessageKey, value: string) => setValues((v) => ({ ...v, [key]: value }));

  /** Insère `{mot}` à l'endroit du curseur, dans le dernier champ utilisé de ce bloc. */
  const insert = (block: Block, word: string) => {
    const el = lastField.current;
    const target = el && (el.name === block.title || el.name === block.body) ? el : null;
    const key = (target?.name as TemplateKey | undefined) ?? block.body;
    const current = values[key];
    const start = target?.selectionStart ?? current.length;
    const end = target?.selectionEnd ?? start;
    const token = `{${word}}`;
    set(key, current.slice(0, start) + token + current.slice(end));
    if (!target) return;
    requestAnimationFrame(() => {
      target.focus();
      target.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const remember = (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => {
    lastField.current = event.currentTarget;
  };
  const color = hex(colorNumber(values.agendaColor));
  const mentions = {
    role: { name: role?.name ?? 'rôle famille', color: role?.color ? hex(role.color) : '#c9cdfb' },
    member: { name: SAMPLE_WARNING.member, color: '#c9cdfb' },
  };

  return (
    <div className="flex flex-col gap-10">
      {BLOCKS.map((block, i) => {
        const template = { title: values[block.title], body: values[block.body] };
        const message =
          block.id === 'report'
            ? renderReport(template, SAMPLE_REPORT)
            : block.id === 'warning'
              ? renderWarning(template, { ...SAMPLE_WARNING, by: creator, at: sample.now }, write)
              : renderAgendaMessage(template, sample.input, write);
        return (
          <section key={block.id} className={cn(i > 0 && 'border-t border-line pt-8')}>
            {(i === 0 || BLOCKS[i - 1]?.group !== block.group) && (
              <p className="mb-4 text-[0.68rem] uppercase tracking-[0.2em] text-or">
                {block.group}
              </p>
            )}
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
              <div className="flex flex-col gap-4">
                <div>
                  <h3 className="font-didone text-[1.35rem] text-ink">{block.heading}</h3>
                  <p className="text-[0.85rem] text-mute">{block.when}</p>
                </div>
                <Field label="Titre">
                  <input
                    name={block.title}
                    value={values[block.title]}
                    maxLength={AGENDA_TITLE_MAX}
                    onChange={(e) => set(block.title, e.target.value)}
                    onFocus={remember}
                    onSelect={remember}
                    className={inputClass}
                  />
                </Field>
                <Field label="Texte">
                  <textarea
                    name={block.body}
                    value={values[block.body]}
                    maxLength={AGENDA_BODY_MAX}
                    rows={block.id === 'report' ? 12 : 5}
                    onChange={(e) => set(block.body, e.target.value)}
                    onFocus={remember}
                    onSelect={remember}
                    className={cn(textareaClass, 'font-mono text-[0.9rem]')}
                  />
                </Field>
                <div>
                  <p className="mb-2 text-[0.7rem] uppercase tracking-[0.18em] text-mute">
                    Mots à insérer
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {block.words.map((w) => (
                      <li key={w.key}>
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => insert(block, w.key)}
                          title={w.help}
                          aria-label={`Insérer {${w.key}} : ${w.help}`}
                          className="rounded-full bg-white/[0.05] px-2.5 py-1 font-mono text-[0.78rem] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-[background-color,box-shadow] duration-150 hover:bg-or/15 hover:shadow-[inset_0_0_0_1px_rgba(216,180,106,0.5)]"
                        >
                          {`{${w.key}}`}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap items-end gap-6">
                  {block.id === 'report' && (
                    <Field label="Envoyé le dimanche à" className="w-52">
                      <select
                        name="reportHour"
                        value={values.reportHour}
                        onChange={(e) => set('reportHour', e.target.value)}
                        className={inputClass}
                      >
                        {HOURS.map((h) => (
                          <option key={h} value={String(h)}>
                            {String(h).padStart(2, '0')} h 00
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      set(block.title, DEFAULTS[block.title]);
                      set(block.body, DEFAULTS[block.body]);
                    }}
                    className={cn(linkClass, block.id === 'report' && 'mb-3')}
                  >
                    Revenir au format d’origine
                  </button>
                </div>
              </div>
              <DiscordPreview
                message={message}
                color={color}
                mention={block.mention ? mentions[block.mention] : null}
              />
            </div>
          </section>
        );
      })}

      <section className="flex flex-wrap items-end gap-4 border-t border-line pt-8">
        <Field label="Couleur des messages" className="w-48">
          <span className="flex items-center gap-3">
            <input
              type="color"
              aria-label="Choisir la couleur"
              value={color}
              onChange={(e) => set('agendaColor', e.target.value.toUpperCase())}
              className="size-9 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-white/20 [&::-webkit-color-swatch-wrapper]:p-0"
            />
            <input
              name="agendaColor"
              value={values.agendaColor}
              maxLength={7}
              onChange={(e) => set('agendaColor', e.target.value)}
              className={cn(inputClass, 'font-mono uppercase')}
            />
          </span>
        </Field>
        <button
          type="button"
          onClick={() => set('agendaColor', DEFAULTS.agendaColor)}
          className={cn(linkClass, 'mb-3')}
        >
          Or d’origine
        </button>
      </section>
    </div>
  );
}
