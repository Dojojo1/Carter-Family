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
  previewTime,
  renderAgendaMessage,
} from '@/utils/agenda-message';
import { cn } from '@/utils/cn';

type Key = keyof typeof AGENDA_MESSAGE_DEFAULTS;
type Values = Record<Key, string>;

const KINDS = [
  {
    kind: 'announce',
    heading: 'Annonce',
    when: 'Postée dès qu’un événement famille est créé.',
    title: 'agendaAnnounceTitle',
    body: 'agendaAnnounceBody',
  },
  {
    kind: 'reminder',
    heading: 'Rappel',
    when: 'Posté au délai choisi sur l’événement. Un événement perso est rappelé en privé, sans mention.',
    title: 'agendaReminderTitle',
    body: 'agendaReminderBody',
  },
] as const;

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

/**
 * Modèles des messages d'agenda (Réglages) : champs, mots à insérer et aperçu fidèle au rendu Discord.
 * Les champs portent les noms des réglages ; le formulaire parent les enregistre.
 */
export function AgendaMessageEditor({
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

  const set = (key: Key, value: string) => setValues((v) => ({ ...v, [key]: value }));

  /** Insère `{mot}` à l'endroit du curseur, dans le dernier champ utilisé. */
  const insert = (word: string) => {
    const el = lastField.current;
    if (!el) return;
    const key = el.name as Key;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const token = `{${word}}`;
    set(key, el.value.slice(0, start) + token + el.value.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const remember = (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => {
    lastField.current = event.currentTarget;
  };
  const color = `#${colorNumber(values.agendaColor).toString(16).padStart(6, '0')}`;
  const roleColor = role?.color ? `#${role.color.toString(16).padStart(6, '0')}` : '#c9cdfb';

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="mb-2 text-[0.7rem] uppercase tracking-[0.18em] text-mute">
          Mots à insérer (clique pour l’ajouter au champ en cours)
        </p>
        <ul className="flex flex-wrap gap-2">
          {AGENDA_PLACEHOLDERS.map((p) => (
            <li key={p.key}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => insert(p.key)}
                title={p.help}
                className="rounded-full bg-white/[0.05] px-3 py-1.5 font-mono text-[0.8rem] text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-[background-color,box-shadow] duration-150 hover:bg-or/15 hover:shadow-[inset_0_0_0_1px_rgba(216,180,106,0.5)]"
              >
                {`{${p.key}}`}
                <span className="ml-2 font-gestion text-[0.72rem] text-mute">{p.help}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {KINDS.map((k) => {
        const message = renderAgendaMessage(
          { title: values[k.title], body: values[k.body] },
          sample.input,
          write,
        );
        return (
          <div
            key={k.kind}
            className="grid gap-6 border-t border-line pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
          >
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="font-didone text-[1.35rem] text-ink">{k.heading}</h3>
                <p className="text-[0.85rem] text-mute">{k.when}</p>
              </div>
              <Field label="Titre">
                <input
                  name={k.title}
                  value={values[k.title]}
                  maxLength={AGENDA_TITLE_MAX}
                  onChange={(e) => set(k.title, e.target.value)}
                  onFocus={remember}
                  onSelect={remember}
                  className={inputClass}
                />
              </Field>
              <Field label="Texte">
                <textarea
                  name={k.body}
                  value={values[k.body]}
                  maxLength={AGENDA_BODY_MAX}
                  rows={5}
                  onChange={(e) => set(k.body, e.target.value)}
                  onFocus={remember}
                  onSelect={remember}
                  className={cn(textareaClass, 'font-mono text-[0.9rem]')}
                />
              </Field>
              <button
                type="button"
                onClick={() => {
                  set(k.title, AGENDA_MESSAGE_DEFAULTS[k.title]);
                  set(k.body, AGENDA_MESSAGE_DEFAULTS[k.body]);
                }}
                className="self-start text-[0.7rem] uppercase tracking-[0.18em] text-mute underline decoration-line underline-offset-[6px] transition-[color] duration-150 hover:text-ink"
              >
                Revenir au format d’origine
              </button>
            </div>

            <figure>
              <figcaption className="mb-2 text-[0.7rem] uppercase tracking-[0.18em] text-mute">
                Aperçu sur Discord
              </figcaption>
              {/* Aperçu fidèle au thème sombre de Discord (couleurs de Discord, pas de la gestion). */}
              <div className="rounded-[0.5rem] bg-[#313338] p-4 font-sans text-[0.94rem] leading-[1.375] text-[#dbdee1] [text-shadow:none]">
                <p className="mb-1.5">
                  <span
                    className="rounded-[3px] px-0.5 font-medium"
                    style={{ color: roleColor, backgroundColor: `${roleColor}26` }}
                  >
                    @{role?.name ?? 'rôle famille'}
                  </span>
                </p>
                <div
                  className="max-w-[26rem] rounded-[4px] border-l-4 bg-[#2b2d31] py-3 pl-3 pr-4"
                  style={{ borderLeftColor: color }}
                >
                  <p className="font-semibold text-[#f2f3f5]">{message.title}</p>
                  {message.description && (
                    <p className="mt-1.5 whitespace-pre-line text-[0.875rem]">
                      {message.description}
                    </p>
                  )}
                </div>
              </div>
            </figure>
          </div>
        );
      })}

      <div className="flex flex-wrap items-end gap-4 border-t border-line pt-6">
        <Field label="Couleur de la barre" className="w-48">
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
          onClick={() => set('agendaColor', AGENDA_MESSAGE_DEFAULTS.agendaColor)}
          className="mb-3 text-[0.7rem] uppercase tracking-[0.18em] text-mute underline decoration-line underline-offset-[6px] transition-[color] duration-150 hover:text-ink"
        >
          Or d’origine
        </button>
      </div>
    </div>
  );
}
