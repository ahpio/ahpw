import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useStore } from '@softov/scena/react';
import type { ActiveTurn, Turn } from '@microsoft/agent-host-protocol';
import { ahpPaths, hostBridge } from '../../bridges/data.js';
import { useChannel } from '../../bridges/channel.js';
import { useMe } from '../../bridges/me.js';
import { NO_OFFERS, type Offers } from '../../bridges/offers.js';
import { BOTS, botsIn, botsReducer, botsRoot, botUri, type BotsState } from '../bots/catalogue.js';
import { Bood } from '../bots/Bood.js';
import { colorOf } from '../bots/look.js';
import { NameMark, textToColor } from '../../shell/NameMark.js';
import { botSlugOf, namesInConfig, participantOf, PARTICIPANTS_KEY, type BotLook, type Participant, type ParticipantBook } from './participant-look.js';
import './participant-look.css';

const NO_BOTS: ReadonlyMap<string, BotLook> = new Map();

/**
 * What names the participants of a chat's turns: the session's `participants`
 * config, the host's bots, each bot not listed read as `bot://<slug>`, and who
 * reads. Nothing is followed or read for a chat whose turns name no bot.
 */
export function useParticipantBook(host: string, turns: readonly Turn[] | undefined, active: ActiveTurn | undefined, configValues: Record<string, unknown> | undefined): ParticipantBook {
  const slugs = useMemo(() => {
    const out = new Set<string>();
    for (const turn of [...(turns ?? []), ...(active === undefined ? [] : [active])]) {
      const slug = botSlugOf(participantOf(turn.message) ?? '');
      if (slug !== undefined) out.add(slug);
    }
    return [...out].sort();
  }, [turns, active]);
  const key = slugs.join('\n');
  const listed = useChannel<BotsState>(host, slugs.length === 0 ? undefined : BOTS, botsReducer);
  const offers = useStore<Offers>(ahpPaths(host).offers) ?? NO_OFFERS;
  const [read, setRead] = useState<ReadonlyMap<string, BotLook>>(NO_BOTS);
  const fromList = useMemo(() => {
    const out = new Map<string, BotLook>();
    for (const bot of botsIn(listed.state)) out.set(bot.id, { name: bot.name || bot.id, color: bot.color, body: bot.body });
    return out;
  }, [listed.state]);
  // A bot the list does not hold, as another person's in a group, is read once on its own.
  const listDone = listed.state !== undefined || listed.error !== null;
  useEffect(() => {
    if (!listDone || key === '') return;
    let live = true;
    const root = botsRoot(offers);
    for (const slug of key.split('\n')) {
      if (fromList.has(slug) || read.has(slug)) continue;
      void hostBridge(host).readText(botUri(root, slug)).then((file) => {
        const said = JSON.parse(file.text ?? '') as { name?: unknown; color?: unknown; body?: unknown };
        const look: BotLook = {
          name: typeof said.name === 'string' && said.name !== '' ? said.name : slug,
          ...(typeof said.color === 'string' ? { color: said.color } : {}),
          ...(typeof said.body === 'string' ? { body: said.body } : {}),
        };
        if (live) setRead((held) => new Map(held).set(slug, look));
      }).catch(() => undefined);
    }
    return () => { live = false; };
    // `read` is left out: a read answered must not ask again for the rest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, key, listDone, fromList, offers]);
  const bots = useMemo(() => (read.size === 0 ? fromList : new Map([...read, ...fromList])), [read, fromList]);
  const named = useMemo(() => namesInConfig(configValues?.[PARTICIPANTS_KEY]), [configValues]);
  const me = useMe(host);
  const mine = me?.kind === 'user' ? me.principal : undefined;
  return useMemo(() => ({ named, bots, ...(mine === undefined ? {} : { me: mine }) }), [named, bots, mine]);
}

/** The colour a participant's name is drawn in: a bot's own, else the one its letter mark has. */
export const participantColor = (who: Participant): string => (who.bot !== undefined ? colorOf(who.bot.color) : textToColor(who.name));

/** The row over a run of one participant's posts: their figure or letter, and their name in their colour. */
export function ParticipantHead({ who }: { who: Participant }): ReactElement {
  return (
    <div className="web-turn__author" data-kind={who.kind} title={who.id}>
      {who.bot === undefined
        ? <NameMark name={who.name} size={20} />
        : <Bood body={who.bot.body ?? 'robot'} color={who.bot.color} width={20} still />}
      <span className="web-turn__author-name" style={{ color: participantColor(who) }}>{who.name}</span>
    </div>
  );
}
