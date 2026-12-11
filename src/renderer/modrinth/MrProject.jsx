// The project page in the Modrinth layout, as the Modrinth app draws it
// (apps/app-frontend/src/pages/project/Index.vue): a PageHeader on top
// (96 px icon, title, summary, downloads, followers and categories, the
// actions on the right) and the project's information in the right sidebar:
// Compatibility, Links, Tags, Creators and Details
// (packages/ui/src/components/project/ProjectSidebar*.vue).
import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { envInfo } from '../components/ui.jsx';
import { LoaderIcon } from '../components/InstanceImage.jsx';
import { call } from '../lib/api.js';
import { t } from '../lib/i18n.js';
import { formatCount, formatDateTime, timeAgo } from '../lib/format.js';
import { SafeImg } from '../lib/images.jsx';
import { versionGroups } from '../../shared/versionRanges.js';
import { SidebarPortal } from './MrShell.jsx';
import { IC } from './mrsize.js';

const LOADER_NAME = { fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt', liteloader: 'LiteLoader', iris: 'Iris', optifine: 'OptiFine', canvas: 'Canvas', vanilla: 'Vanilla', minecraft: 'Minecraft', datapack: 'Data Pack' };
const loaderName = (l) => LOADER_NAME[l] || l.charAt(0).toUpperCase() + l.slice(1);
const LEGACY = () => ({ 'All legacy versions': t('Todas las versiones antiguas'), 'All alpha and beta versions': t('Todas las alpha y beta'), 'All alpha versions': t('Todas las alpha'), 'All beta versions': t('Todas las beta') });
const SITE = { curseforge: 'CurseForge', modrinth: 'Modrinth' };

// the full list of game versions, once per session (for the ranges)
let tagsCache = null;
function useGameVersionTags() {
  const [tags, setTags] = useState(tagsCache || []);
  useEffect(() => {
    if (tagsCache) return undefined;
    let alive = true;
    call('platforms.gameVersions')
      .then((list) => {
        tagsCache = list || [];
        if (alive) setTags(tagsCache);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return tags;
}

const open = (url) => url && call('app.openExternal', url);
const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// ------------------------------------------------------------ header
export function MrProjectHead({ p, children }) {
  return (
    <header className="mr-proj-head">
      <SafeImg
        className="mr-proj-icon"
        src={p.icon}
        alt=""
        fallback={
          <span className="mr-proj-icon ph">
            <Icon name="box" size={IC.s6 * 2} />
          </span>
        }
      />
      <div className="mr-proj-head-text">
        <h1>{p.title}</h1>
        {p.description ? <p className="mr-proj-summary">{p.description}</p> : null}
        <div className="mr-inst-meta mr-proj-meta">
          <span className="mr-meta-item" data-tip={formatCount(p.downloads)}>
            <Icon name="download" size={IC.s5} />
            {p.downloads === 1 ? t('1 descarga') : t('{n} descargas', { n: formatCount(p.downloads) })}
          </span>
          {p.follows !== undefined ? (
            <span className="mr-meta-item" data-tip={formatCount(p.follows)}>
              <Icon name="heart" size={IC.s5} />
              {p.follows === 1 ? t('1 seguidor') : t('{n} seguidores', { n: formatCount(p.follows) })}
            </span>
          ) : null}
          {(p.categories || []).length ? (
            <span className="mr-meta-item mr-proj-cats">
              <span className="mr-proj-cat-list">
                {p.categories.map((c) => (
                  <span key={c} className="mr-chip">
                    {c}
                  </span>
                ))}
              </span>
            </span>
          ) : null}
        </div>
      </div>
      <div className="mr-proj-actions">{children}</div>
    </header>
  );
}

// ------------------------------------------------------------ sidebar
function Section({ title, children, className = '' }) {
  return (
    <section className={`mr-side-section mr-proj-side ${className}`}>
      <h2 className="mr-proj-side-title">{title}</h2>
      {children}
    </section>
  );
}

function Compatibility({ p }) {
  const tags = useGameVersionTags();
  const groups = versionGroups(p.gameVersions || [], tags);
  const loaders = (p.loaders || []).filter((l) => l && l !== 'minecraft');
  const env = p.type === 'mod' || p.type === 'modpack' ? envInfo(p.env) : null;
  const envTags = !env ? [] : p.env === 'client' ? [['monitor', t('Cliente')]] : p.env === 'server' ? [['server', t('Servidor')]] : [['envBoth', t('Cliente y servidor')]];
  if (!groups.length && !loaders.length && !envTags.length) return null;
  return (
    <Section title={t('Compatibilidad')} className="mr-proj-compat">
      {groups.length ? (
        <div className="mr-proj-side-group">
          <h3>{t('Minecraft: Java Edition')}</h3>
          <div className="mr-proj-tags">
            {groups.map((g) => (
              <span key={g.label} className="mr-chip" data-tip={g.versions.length > 1 ? g.versions.join(', ') : undefined}>
                {LEGACY()[g.label] || g.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      {loaders.length && p.type !== 'resourcepack' ? (
        <div className="mr-proj-side-group">
          <h3>{t('Plataformas')}</h3>
          <div className="mr-proj-tags">
            {loaders.map((l) => (
              <span key={l} className={`mr-chip loader loader-${l}`}>
                <LoaderIcon loader={l} size={IC.s4} />
                {loaderName(l)}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      {envTags.length ? (
        <div className="mr-proj-side-group">
          <h3>{t('Entornos compatibles')}</h3>
          <div className="mr-proj-tags">
            {envTags.map(([icon, label]) => (
              <span key={label} className="mr-chip env" data-tip={env.tip}>
                <Icon name={icon} size={IC.s4} />
                {label}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </Section>
  );
}

const DONATION_ICON = { 'ko-fi': 'kofi', patreon: 'patreon', paypal: 'paypal', github: 'heartHandshake', bmac: 'heartHandshake' };
const DONATION_LABEL = () => ({ 'ko-fi': t('Donar en Ko-fi'), patreon: t('Donar en Patreon'), paypal: t('Donar en PayPal'), github: t('Patrocinar en GitHub'), bmac: t('Invítale un café'), other: t('Donar') });

function LinkRow({ icon, label, url }) {
  return (
    <button className="mr-proj-link" onClick={() => open(url)} data-tip={url}>
      <Icon name={icon} size={IC.s5} />
      <span>{label}</span>
      <Icon name="external" size={IC.s4} className="mr-proj-link-ext" />
    </button>
  );
}

function Links({ p, alsoOn, onAlsoOn }) {
  const l = p.links || {};
  const donations = l.donations || [];
  const main = [
    l.issues ? <LinkRow key="issues" icon="issues" label={t('Reportar problemas')} url={l.issues} /> : null,
    l.source ? <LinkRow key="source" icon="code" label={t('Ver código fuente')} url={l.source} /> : null,
    l.wiki ? <LinkRow key="wiki" icon="wiki" label={t('Visitar la wiki')} url={l.wiki} /> : null,
    l.discord ? <LinkRow key="discord" icon="discord" label={t('Unirse al servidor de Discord')} url={l.discord} /> : null,
  ].filter(Boolean);
  return (
    <Section title={t('Enlaces')}>
      <div className="mr-proj-links">
        {main}
        {main.length && donations.length ? <hr /> : null}
        {donations.map((d) => (
          <LinkRow key={d.url} icon={DONATION_ICON[d.platform] || 'heartHandshake'} label={DONATION_LABEL()[d.platform] || DONATION_LABEL().other} url={d.url} />
        ))}
        {main.length || donations.length ? <hr /> : null}
        <LinkRow icon="globe" label={t('Abrir en {site}', { site: SITE[p.source] || p.source })} url={p.url} />
        {alsoOn ? (
          <button className="mr-proj-link" onClick={onAlsoOn}>
            <Icon name="swap" size={IC.s5} />
            <span>{t('Ver también en {s}', { s: SITE[alsoOn.source] || alsoOn.source })}</span>
          </button>
        ) : null}
      </div>
    </Section>
  );
}

function Tags({ p }) {
  if (!(p.categories || []).length) return null;
  return (
    <Section title={t('Etiquetas')}>
      <div className="mr-proj-tags">
        {p.categories.map((c) => (
          <span key={c} className="mr-chip">
            {c}
          </span>
        ))}
      </div>
    </Section>
  );
}

function Creators({ p }) {
  const members = p.members && p.members.length ? p.members : p.author ? [{ name: p.author, role: '', owner: true, avatar: null, url: null }] : [];
  if (!members.length) return null;
  return (
    <Section title={t('Creadores')}>
      <div className="mr-proj-creators">
        {members.map((m) => {
          const Tag = m.url ? 'button' : 'div';
          return (
            <Tag key={m.name} className="mr-proj-creator" onClick={m.url ? () => open(m.url) : undefined}>
              <SafeImg className="mr-proj-avatar" src={m.avatar} alt="" fallback={<span className="mr-proj-avatar ph">{m.name.charAt(0).toUpperCase()}</span>} />
              <span className="mr-proj-creator-text">
                <span className="mr-proj-creator-name">
                  <span>{m.name}</span>
                  {m.owner ? (
                    <span className="mr-proj-crown" data-tip={t('Dueño del proyecto')}>
                      <Icon name="crown" size={IC.s4} />
                    </span>
                  ) : null}
                  {m.url ? <Icon name="external" size={IC.s4} className="mr-proj-link-ext" /> : null}
                </span>
                {m.role ? <small>{m.role}</small> : null}
              </span>
            </Tag>
          );
        })}
      </div>
    </Section>
  );
}

function Details({ p }) {
  const published = p.published || p.created;
  const rows = [];
  if (p.license)
    rows.push(
      <div key="license" className="mr-proj-detail">
        <Icon name="bookText" size={IC.s5} />
        <span>
          {t('Licencia')}{' '}
          {p.licenseUrl ? (
            <button className="mr-proj-inline-link" onClick={() => open(p.licenseUrl)}>
              {p.license}
            </button>
          ) : (
            <span className="mr-proj-license">{p.license}</span>
          )}
        </span>
      </div>,
    );
  if (published)
    rows.push(
      <div key="published" className="mr-proj-detail" data-tip={formatDateTime(Date.parse(published))}>
        <Icon name="calendar" size={IC.s5} />
        <span>{capitalize(t('Publicado {when}', { when: timeAgo(published).toLowerCase() }))}</span>
      </div>,
    );
  if (p.updated)
    rows.push(
      <div key="updated" className="mr-proj-detail" data-tip={formatDateTime(Date.parse(p.updated))}>
        <Icon name="version" size={IC.s5} />
        <span>{capitalize(t('Actualizado {when}', { when: timeAgo(p.updated).toLowerCase() }))}</span>
      </div>,
    );
  if (!rows.length) return null;
  return (
    <Section title={t('Detalles')}>
      <div className="mr-proj-details">{rows}</div>
    </Section>
  );
}

export function MrProjectSidebar({ p, alsoOn, onAlsoOn }) {
  return (
    <SidebarPortal>
      <Compatibility p={p} />
      <Links p={p} alsoOn={alsoOn} onAlsoOn={onAlsoOn} />
      <Tags p={p} />
      <Creators p={p} />
      <Details p={p} />
    </SidebarPortal>
  );
}
