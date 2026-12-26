import { useMemo, useState, type ReactElement } from 'react';
import { useI18n } from '@softov/scena/react';
import { ItemRow, Listable, Note, Row, TextField } from '../../ui/index.js';
import type { AgentInfo } from '@microsoft/agent-host-protocol';

type ModelInfo = AgentInfo['models'][number];
import { plural } from '../../i18n/locales.js';
import { matchesModel } from './model-search.js';
import { limitsOf } from './words.js';
import './models.css';

/** The policy states a person reads, under `agents/page/policy/<state>`; an enabled model says nothing. */
const POLICY = new Set(['disabled', 'unconfigured']);

/** A model's limits as icons and sizes, the same in a row of the table and in a list row. */
function Limits({ model }: { model: ModelInfo }): ReactElement {
  return (
    <span className="web-limits">
      {limitsOf(model).map((limit) => (
        <span key={limit.title} title={limit.title} aria-label={limit.title}><span aria-hidden="true">{limit.icon}</span>{limit.text}</span>
      ))}
    </span>
  );
}

/** An agent's models: a search over a table of each model's name, id, limits and policy. */
export function Models({ agent }: { agent: AgentInfo }): ReactElement {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const shown = useMemo(() => agent.models.filter((one) => matchesModel(one, query)), [agent.models, query]);
  const policyOf = (model: ModelInfo): string => (model.policyState !== undefined && POLICY.has(String(model.policyState))
    ? t(`agents/page/policy/${String(model.policyState)}`)
    : '');
  if (agent.models.length === 0) return <Note>{t('agents/page/noModels')}</Note>;
  return (
    <Listable<ModelInfo>
      items={shown}
      getKey={(model) => model.id}
      toolbar={(
        <Row align="center" wrap gap="var(--oo-spacing-sm)">
          <TextField type="search" weight={1} value={query} placeholder={t('connectors/models/search')} onChange={setQuery} />
          <Note inline>
            {query === '' ? plural('connectors/models/count', agent.models.length) : plural('connectors/models/shown', agent.models.length, { shown: shown.length })}
          </Note>
        </Row>
      )}
      emptyState={<Note>{t('agents/page/noModelMatch')}</Note>}
      // Too narrow for a table, which is also how the list draws before it has
      // measured itself: the name over the id, with the limits at the end.
      renderListRow={(model) => (
        <ItemRow
          title={model.name}
          line={<code>{model.id}</code>}
          trail={<><Limits model={model} />{policyOf(model)}</>}
          hint={model.id}
        />
      )}
      // The name and the id are the long ones, so they take the room the short
      // columns leave; a limit and a policy are a few characters and never wrap.
      columns={[
        {
          key: 'name',
          label: t('agents/page/columns/name'),
          sortable: true,
          width: 'minmax(0, 1fr)',
          titleProps: (model) => (model === undefined ? {} : { title: model.name }),
          render: (model) => model.name,
        },
        {
          key: 'id',
          label: t('agents/page/columns/id'),
          sortable: true,
          width: 'minmax(0, 1fr)',
          titleProps: (model) => (model === undefined ? {} : { title: model.id }),
          render: (model) => <code>{model.id}</code>,
        },
        {
          key: 'limits',
          label: t('agents/page/columns/limits'),
          width: 'max-content',
          render: (model) => <Limits model={model} />,
        },
        {
          key: 'policy',
          label: '',
          width: 'max-content',
          render: (model) => policyOf(model),
        },
      ]}
    />
  );
}
