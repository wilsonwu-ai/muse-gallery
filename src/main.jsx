import { createRoot } from 'react-dom/client';
import { useState, useEffect, useRef, useContext, createContext } from 'react';
import {
  Heart,
  Star,
  Search,
  ChevronDown,
  Play,
  X,
  Menu,
  FileText,
  ChevronRight,
  Download,
} from 'lucide-react';
import {
  catalog,
  topics,
  specials,
  standalone,
  category,
  localized,
  repo,
  copyText,
  download,
} from './library';
import { Face } from './Face';
import './style.css';

const AppContext = createContext(null);
const useApp = () => useContext(AppContext);
const storageKey = 'dx-motion-prompts-v1';
function restore() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}
const initial = restore();
const empty = { tab: 'all', kind: '', topic: '', query: '', filter: false };
function App() {
  const [prefs, setPrefs] = useState({ lang: 'En', saved: [], likes: [], counts: {}, mine: [], ...initial });
  const [view, setView] = useState(empty);
  const [id, show] = useState(() => location.hash.slice(1));
  const [notice, say] = useState('');
  const [menu, toggleMenu] = useState('');
  const timer = useRef(null);
  function toast(msg) {
    clearTimeout(timer.current);
    say(msg);
    timer.current = setTimeout(() => say(''), 2000);
  }
  const { lang, saved, likes, mine, counts } = prefs;
  const t = (en, zh) => (lang === 'En' ? en : zh);
  const label = (p, name = 'title') => localized(p, name, lang);
  const all = [...catalog, ...mine];
  const current = all.find((p) => p.slug === id);
  const editBase = id.startsWith('edit/') ? all.find((p) => p.slug === id.slice(5)) : null;
  const dialog = current || editBase || ['create', 'guide'].includes(id);
  function update(obj) {
    setPrefs((prev) => ({ ...prev, ...obj }));
  }
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs));
    } catch {
      toast(t('Storage unavailable. Changes are temporary.', '当前无法使用本地存储。'));
    }
  }, [prefs]);
  useEffect(() => {
    document.documentElement.lang = t('en', 'zh-CN');
    document.title =
      (current ? label(current) : t('Motion Prompts', '动作提示')) + ' | ' + t('DX Studio', 'DX工作室');
  }, [lang, current]);
  useEffect(() => {
    function pop() {
      show(location.hash.slice(1));
      toggleMenu('');
      say('');
    }
    window.addEventListener('popstate', pop);
    window.addEventListener('hashchange', pop);
    return () => {
      window.removeEventListener('popstate', pop);
      window.removeEventListener('hashchange', pop);
    };
  }, []);
  function open(slug) {
    toggleMenu('');
    say('');
    history[dialog ? 'replaceState' : 'pushState']({ overlay: true }, '', '#' + slug);
    show(slug);
  }
  function close() {
    if (history.state?.overlay) history.back();
    else {
      history.replaceState({}, '', location.pathname + location.search);
      show('');
    }
  }
  function go(changes = {}) {
    toggleMenu('');
    if (dialog) close();
    setView({ ...empty, ...changes });
    window.scrollTo(0, 0);
  }
  function patch(changes) {
    setView((v) => ({ ...v, ...changes }));
    window.scrollTo(0, 0);
  }
  function search() {
    toggleMenu('');
    if (view.tab === 'topics') go({ filter: true });
    else patch({ filter: true });
    requestAnimationFrame(() => document.getElementById('query')?.focus());
  }
  useEffect(() => {
    const click = (e) => {
      if (!e.target.closest('.menu-wrap')) toggleMenu('');
    };
    const key = (e) => {
      if (dialog) return;
      if (e.key === 'Escape') {
        if (menu) toggleMenu('');
        else if (view.filter) go({ tab: view.tab });
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.target.matches('input,textarea,select')) {
        e.preventDefault();
        search();
      }
    };
    document.addEventListener('pointerdown', click);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', click);
      document.removeEventListener('keydown', key);
    };
  }, [menu, view, dialog]);
  function toggle(key, p) {
    const list = prefs[key];
    update({ [key]: list.includes(p.slug) ? list.filter((s) => s !== p.slug) : [p.slug, ...list] });
  }
  async function copy(value, p) {
    const ok = await copyText(value);
    if (ok && p)
      setPrefs((prev) => ({ ...prev, counts: { ...prev.counts, [p.slug]: (prev.counts[p.slug] || 0) + 1 } }));
    toast(
      ok
        ? p
          ? t('Prompt copied', '提示词已复制')
          : t('Link copied', '链接已复制')
        : t('Copy unavailable. Select the text to copy it.', '请选中文字手动复制。'),
    );
  }
  const terms = view.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const visible = all.filter((p) => {
    if (view.tab === 'saved' && !saved.includes(p.slug)) return false;
    if (view.tab === 'mine' && !p.personal) return false;
    if (view.tab === 'liked' && !likes.includes(p.slug)) return false;
    if (view.kind && view.kind !== p.kind) return false;
    if (view.topic === 'single' ? !standalone.includes(p) : view.topic && view.topic !== p.topicSlug)
      return false;
    if (terms.length) {
      const fields = [
        p.modelName,
        p.titleEn,
        p.titleZh,
        p.featured,
        p.tagsEn,
        p.tagsZh,
        p.ratio,
        p.promptEn,
        p.promptZh,
        p.author,
        category(p, lang),
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => fields.includes(term));
    }
    return true;
  });
  const ctx = {
    t,
    label,
    lang,
    prefs,
    update,
    go,
    patch,
    open,
    close,
    view,
    toggle,
    copy,
    menu,
    toggleMenu,
    search,
  };
  return (
    <AppContext.Provider value={ctx}>
      <Header />
      <main>
        {view.tab === 'topics' ? (
          <Collections />
        ) : (
          <>
            {(view.filter || view.tab !== 'all' || view.topic || view.kind) && (
              <Filters count={visible.length} />
            )}
            <div className="cards">
              {visible.map((p) => (
                <Card key={p.slug} p={p} />
              ))}
            </div>
            {!visible.length && (
              <div className="empty">
                <h2>
                  {view.filter
                    ? t('No matches', '没有匹配结果')
                    : view.tab === 'mine'
                      ? t('No personal prompts yet', '尚未创建提示词')
                      : view.tab === 'liked'
                        ? t('No likes yet', '还没有喜欢的内容')
                        : t('No saved prompts yet', '还没有收藏')}
                </h2>
                <p>
                  {view.filter
                    ? t('Try a shorter search or clear the filters.', '请尝试缩短搜索词或清除筛选条件。')
                    : view.tab === 'mine'
                      ? t(
                          'Create a prompt or edit a copy from the library.',
                          '新建提示词或编辑库中的提示词副本。',
                        )
                      : view.tab === 'liked'
                        ? t('Tap a heart to find a prompt here.', '点按心形按钮即可在这里看到喜欢的提示词。')
                        : t('Use the star on a preview to save it here.', '点按星号即可收藏提示词。')}
                </p>
                <button
                  className="primary"
                  onClick={() => (view.tab === 'mine' && !view.filter ? open('create') : go())}
                >
                  {view.tab === 'mine' && !view.filter
                    ? t('Create prompt', '创建提示')
                    : t('Explore all', '浏览全部')}
                </button>
              </div>
            )}
          </>
        )}
      </main>
      {dialog ? (
        <Modal key={id} type={current?.slug === 'face' ? 'wide' : !current ? 'small' : ''}>
          {current ? <Detail p={current} /> : id === 'guide' ? <Guide /> : <Editor base={editBase} />}
          <Toast msg={notice} />
        </Modal>
      ) : (
        <Toast msg={notice} />
      )}
    </AppContext.Provider>
  );
}

function Header() {
  const { t, go, view, open, prefs, lang, update, menu, toggleMenu, search } = useApp();
  const nav = [
    ['all', t('Explore', '探索')],
    ['saved', t('Saved', '已保存')],
    ['topics', t('Collections', '主题合集')],
  ];
  const controls = (
    <>
      {nav.map(([k, name]) => (
        <button
          key={k}
          className={'nav-item ' + (view.tab === k ? 'active' : '')}
          onClick={() => go({ tab: k })}
        >
          {k === 'saved' && <Star />}
          {name}
          {k === 'saved' && prefs.saved.length > 0 ? ' ' + prefs.saved.length : ''}
        </button>
      ))}
      <button className="nav-item" onClick={() => open('create')}>
        {t('Create prompt', '创建提示')}
      </button>
      <button className="nav-item" onClick={() => open('guide')}>
        {t('Data guide', '数据指南')}
      </button>
    </>
  );
  return (
    <header>
      <button className="brand" onClick={() => go()}>
        <img width="32" height="32" src="./icon.svg" alt="" />
        {t('DX Studio', 'DX工作室')}
      </button>
      <div className="menu-wrap">
        <button
          className="project"
          aria-expanded={menu === 'projects'}
          onClick={() => toggleMenu(menu === 'projects' ? '' : 'projects')}
        >
          {t('Projects', '项目')}
          <ChevronDown />
        </button>
        {menu === 'projects' && (
          <div className="menu">
            {specials.map((p) => (
              <button key={p.slug} onClick={() => open(p.slug)}>
                <img src={p.poster} alt="" />
                <span>
                  {p['title' + lang]}
                  <small>{p.modelName}</small>
                </span>
              </button>
            ))}
            <hr />
            <button onClick={() => go({ tab: 'mine' })}>
              {t('My prompts', '我的提示词')}
              <small>{prefs.mine.length}</small>
            </button>
            <button onClick={() => go({ tab: 'liked' })}>
              {t('Liked', '已喜欢')}
              <small>{prefs.likes.length}</small>
            </button>
            <hr />
            <button onClick={() => go({ filter: true, kind: 'video' })}>
              {t('Video prompts', '视频提示词')}
            </button>
            <button onClick={() => go({ filter: true, kind: 'image' })}>
              {t('Image prompts', '图片提示词')}
            </button>
            <button onClick={() => go({ topic: 'single', filter: true })}>
              {t('Standalone examples', '独立示例')}
            </button>
          </div>
        )}
      </div>
      <span className="site-title">{t('Motion Prompts', '动作提示')}</span>
      <nav>{controls}</nav>
      <button
        className="nav-item search"
        aria-label={t('Search prompts', '搜索提示词')}
        title={t('Search (/)', '搜索 (/)')}
        onClick={search}
      >
        <Search />
      </button>
      <button className="nav-item locale" onClick={() => update({ lang: lang === 'En' ? 'Zh' : 'En' })}>
        {t('中文', 'EN')}
      </button>
      <div className="menu-wrap hamburger">
        <button
          aria-label={t('Navigation', '导航')}
          aria-expanded={menu === 'nav'}
          onClick={() => toggleMenu(menu === 'nav' ? '' : 'nav')}
        >
          <Menu />
        </button>
        {menu === 'nav' && <div className="menu">{controls}</div>}
      </div>
    </header>
  );
}

function Filters({ count }) {
  const { view, t, label, patch, go } = useApp();
  return (
    <div className="filters">
      {view.tab !== 'all' && (
        <strong>
          {
            { saved: t('Saved', '已保存'), liked: t('Liked', '已喜欢'), mine: t('My prompts', '我的提示词') }[
              view.tab
            ]
          }
        </strong>
      )}
      {view.filter && (
        <>
          <label className="query">
            <Search />
            <input
              type="search"
              id="query"
              aria-label={t('Search', '搜索')}
              placeholder={t('Search titles, prompts and tags', '搜索标题、提示词和标签')}
              value={view.query}
              onChange={(e) => patch({ query: e.target.value })}
            />
          </label>
          <select
            aria-label={t('Media type', '媒体类型')}
            value={view.kind}
            onChange={(e) => patch({ kind: e.target.value })}
          >
            <option value="">{t('All media', '全部类型')}</option>
            <option value="video">{t('Video', '视频')}</option>
            <option value="image">{t('Image', '图片')}</option>
          </select>
          <select
            aria-label={t('Topic', '主题')}
            value={view.topic}
            onChange={(e) => patch({ topic: e.target.value })}
          >
            <option value="">{t('All topics', '全部主题')}</option>
            {topics.map((c) => (
              <option value={c.slug} key={c.slug}>
                {label(c)}
              </option>
            ))}
            <option value="single">{t('Standalone examples', '独立示例')}</option>
          </select>
        </>
      )}
      <span aria-live="polite">
        {count} {t(count === 1 ? 'result' : 'results', '条')}
      </span>
      <button
        className="icon"
        onClick={() => go({ tab: view.filter ? view.tab : 'all' })}
        aria-label={t('Clear filters', '清除筛选')}
      >
        <X />
      </button>
    </div>
  );
}

function Save({ p, card = false }) {
  const { t, prefs, toggle } = useApp(),
    on = prefs.saved.includes(p.slug);
  const s = on ? t('Saved', '已保存') : t('Save', '收藏');
  return (
    <button
      className={card ? 'save' : 'btn'}
      aria-label={on ? t('Remove from saved', '取消收藏') : s}
      aria-pressed={on}
      onClick={() => toggle('saved', p)}
    >
      <Star fill={on ? 'currentColor' : 'none'} />
      {!card && s}
    </button>
  );
}
function Like({ p }) {
  const { t, prefs, toggle } = useApp(),
    on = prefs.likes.includes(p.slug);
  return (
    <button
      className="like"
      aria-label={t('Like', '喜欢')}
      aria-pressed={on}
      onClick={() => toggle('likes', p)}
    >
      <Heart fill={on ? 'currentColor' : 'none'} />
      {Number(on)}
    </button>
  );
}
function Card({ p }) {
  const { t, open, lang, prefs, copy, label } = useApp();
  const title = p.featured?.[+(lang === 'Zh')] || label(p);
  const face = p.slug === 'face';
  return (
    <article className="card">
      <div className="media">
        <button className="preview" onClick={() => open(p.slug)} aria-label={title}>
          {p.poster ? (
            <img
              loading="lazy"
              src={p.poster}
              alt=""
              className={p.w / p.h > 1.78 && p.w / p.h < 2 ? 'fill' : ''}
            />
          ) : (
            <FileText className="blank" />
          )}
          {p.kind === 'video' && p.file && (
            <span className="play">
              <Play fill="currentColor" strokeWidth={0} />
            </span>
          )}
          {p.ratio && <span className="ratio">{p.ratio}</span>}
          <span className="duration">
            {p.duration
              ? p.duration + t('s', '秒')
              : p.kind === 'image'
                ? t('Image', '图片')
                : t('Text', '文字')}
          </span>
        </button>
        <Save card p={p} />
      </div>
      <div className="content">
        <div className="eyeline">
          <span className="model">{p.modelName}</span>
          {category(p, lang)}
        </div>
        <button className="cardTitle" title={label(p)} onClick={() => open(p.slug)}>
          {title}
        </button>
        <span className="caption">
          {face ? t('Workflow preview', '工作流预览') : t('Prompt preview', '原文预览')}
        </span>
        <p className="excerpt">{label(p, 'prompt')}</p>
        <small>{p.author || (p.personal ? t('My prompts', '我的提示词') : 'Awesome Muse Prompts')}</small>
        <div className="stats">
          <span>{face ? 'GNM v4' : t('Copies ', '复制 ') + (prefs.counts[p.slug] || 0)}</span>
          <Like p={p} />
        </div>
        <div className="actions">
          <button className="btn" onClick={() => open(p.slug)}>
            {t('View details', '查看原文')}
          </button>
          <button className="primary" onClick={() => (face ? open(p.slug) : copy(label(p, 'prompt'), p))}>
            {face ? t('Open workflow', '打开工作流') : t('Copy prompt', '复制提示')}
          </button>
        </div>
      </div>
    </article>
  );
}

function Collections() {
  const { t, label, go, open, lang } = useApp();
  return (
    <section className="collections">
      <div className="row">
        <h1>
          {t('Topic collections', '主题合集')} <span>({topics.length})</span>
        </h1>
        <button className="jump" onClick={() => document.getElementById('singles').scrollIntoView()}>
          {t('Standalone examples ↓', '独立示例 ↓')}
        </button>
      </div>
      <div className="collection-grid">
        {topics.map((c) => (
          <button key={c.slug} className="collection" onClick={() => go({ topic: c.slug, filter: true })}>
            <div>
              <img src={'./topics/' + c.slug + '.jpg'} loading="lazy" alt="" />
              <span>
                {c.count} {t('prompts', '条提示词')}
              </span>
            </div>
            <strong>
              {label(c)} <ChevronRight />
            </strong>
            <p>{label(c, 'description')}</p>
          </button>
        ))}
      </div>
      <h1 id="singles">
        {t('Standalone examples', '独立示例')} <span>({standalone.length})</span>
      </h1>
      <div className="collection-grid">
        {standalone.map((p) => (
          <button className="collection" key={p.slug} onClick={() => open(p.slug)}>
            <div>
              <img src={p.poster} loading="lazy" alt="" />
              <span>
                {p.kind} · {p.ratio}
              </span>
              {p.kind === 'video' && (
                <i className="play">
                  <Play fill="currentColor" strokeWidth={0} />
                </i>
              )}
            </div>
            <strong>{label(p)}</strong>
            <p>{p['tags' + lang].map((tag) => '#' + tag).join(' ')}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function Toast({ msg }) {
  return msg ? (
    <div className="toast" role="status">
      {msg}
    </div>
  ) : null;
}
function Modal({ children, type }) {
  const ref = useRef(null);
  const { close, t } = useApp();
  useEffect(() => {
    const el = ref.current,
      focus = document.activeElement;
    el.showModal();
    document.body.classList.add('locked');
    return () => {
      el.close();
      document.body.classList.remove('locked');
      focus?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      className={type}
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="modalInner">
        <button aria-label={t('Close', '关闭')} className="icon close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </dialog>
  );
}

function Detail({ p }) {
  const { t, lang, label, go, prefs, open, copy } = useApp();
  const [version, setVersion] = useState(p['prompt' + lang] ? lang : p.promptEn ? 'En' : 'Zh');
  const gym = p.slug === 'gym';
  const [reference, setReference] = useState(!__HAS_TAKE__),
    [chapter, setChapter] = useState(0);
  const player = useRef(null),
    jump = useRef(null);
  // Match scene progress when comparing clips with slightly different cuts.
  function switchTake(next) {
    if (next === reference) return;
    const video = player.current;
    const time = video.currentTime;
    const i = Math.max(0, moments.filter((cue) => cue <= time).length - 1);
    jump.current = {
      i,
      progress: (time - moments[i]) / ((moments[i + 1] || 30) - moments[i]),
      paused: video.paused,
      muted: video.muted,
      volume: video.volume,
    };
    setReference(next);
  }
  function loaded(event) {
    const video = event.currentTarget;
    if (jump.current) {
      const { i, progress, paused, muted, volume } = jump.current;
      jump.current = null;
      video.currentTime = moments[i] + progress * ((moments[i + 1] || 30) - moments[i]);
      video.muted = muted;
      video.volume = volume;
      if (paused) {
        video.pause();
        return;
      }
    }
    video.play().catch(() => {
      if (video === player.current) {
        video.muted = true;
        video.play().catch(() => {});
      }
    });
  }
  const moments = reference ? [0, 178 / 24, 379 / 24, 541 / 24] : [0, 7.5, 374 / 24, 550 / 24];
  const video = p.kind === 'video';
  const src = gym && reference ? 'gym/reference.mp4' : p.file;
  const prompt = p['prompt' + version];
  const share = !p.personal && (
    <button className="btn" onClick={() => copy(location.href)}>
      {location.protocol === 'file:' ? t('Copy local link', '复制本地链接') : t('Copy link', '复制链接')}
    </button>
  );
  if (p.slug === 'face')
    return <Face p={p} t={t} save={<Save p={p} />} like={<Like p={p} />} share={share} />;
  return (
    <>
      <div className="model">{p.modelName}</div>
      <h2 id="dialog-title">{label(p)}</h2>
      <p className="meta">
        {[
          p.duration ? p.duration + t('s', '秒') : '',
          p.ratio,
          p.w ? p.w + '×' + p.h : '',
          category(p, lang),
          gym ? t('Mandarin', '中文原声') : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div className={'split ' + (!src ? 'no-media' : '')}>
        <section className="writing">
          <div className="heading">
            <div>
              <h3>
                {version === 'Zh' ? t('Chinese prompt', '中文提示词') : t('English prompt', '英文提示词')}
              </h3>
              <small>
                {gym
                  ? t('Adapted for four reference images', '四图参考改编版')
                  : t('Copy this version', '复制当前语言版本')}
              </small>
            </div>
            <button className="primary" onClick={() => copy(prompt, p)}>
              {t('Copy prompt', '复制提示')}
            </button>
          </div>
          <div className="tabs">
            {['En', 'Zh'].map(
              (k) =>
                p['prompt' + k] && (
                  <button aria-pressed={version === k} key={k} onClick={() => setVersion(k)}>
                    {k === 'En' ? 'English' : '中文'}
                  </button>
                ),
            )}
          </div>
          <div className="prompt" key={version} tabIndex="0" lang={version === 'En' ? 'en' : 'zh-CN'}>
            {prompt.trim()}
          </div>
          <div className="tags">
            {p['tags' + lang].map((tag) => (
              <button key={tag} onClick={() => go({ filter: true, query: tag })}>
                {tag}
              </button>
            ))}
          </div>
          <div className="row compact">
            <small>
              {t('Copies ', '复制 ')}
              {prefs.counts[p.slug] || 0}
            </small>
            <Like p={p} />
          </div>
          <div className="row compact">
            <Save p={p} />
            {share}
            <button className="btn" onClick={() => open('edit/' + p.slug)}>
              {p.personal ? t('Edit', '编辑') : t('Edit a copy', '编辑副本')}
            </button>
            <button className="btn" onClick={() => download(p.slug + '-' + version + '.txt', prompt)}>
              <Download />
              TXT
            </button>
          </div>
        </section>
        {src && (
          <section className="output">
            {gym ? (
              <div className="tabs">
                {__HAS_TAKE__ && (
                  <button aria-pressed={!reference} onClick={() => switchTake(false)}>
                    {t('New take', '新生成')}
                  </button>
                )}
                <button aria-pressed={reference} onClick={() => switchTake(true)}>
                  {t('Reference', '原片')}
                </button>
              </div>
            ) : (
              <h3>{video ? t('Generated video', '生成视频') : t('Generated image', '生成图片')}</h3>
            )}
            {video ? (
              <video
                key={src}
                ref={player}
                className={'result ' + (p.w >= p.h ? 'landscape' : 'portrait')}
                loop
                playsInline
                controls
                preload="auto"
                src={src}
                poster={gym && reference ? 'gym/references/01.jpg' : p.poster}
                onTimeUpdate={(e) =>
                  gym &&
                  setChapter(
                    moments.filter((start) => start <= e.currentTarget.currentTime + 0.001).length - 1,
                  )
                }
                onLoadedMetadata={loaded}
              />
            ) : (
              <a href={src} target="_blank" rel="noreferrer">
                <img className="result" src={src} alt={label(p)} />
              </a>
            )}
            {gym && (
              <div className="chapters">
                {[t('Bench', '训练凳'), t('Curls', '哑铃'), t('Plank', '平板'), t('Goodbye', '道别')].map(
                  (name, i) => (
                    <button
                      key={name}
                      aria-pressed={chapter === i}
                      onClick={() => {
                        player.current.currentTime = moments[i];
                        player.current.play().catch(() => {});
                      }}
                    >
                      <span>0:{moments[i].toFixed(2).padStart(5, '0')}</span>
                      {name}
                    </button>
                  ),
                )}
              </div>
            )}
            <div className="source">
              <small>
                {gym
                  ? reference
                    ? '@DeepWhiteAI'
                    : t('Recreated with Muse Video 2', 'Muse Video 2 重新生成')
                  : p.personal
                    ? t('Local copy', '本地副本')
                    : 'Muse AI Generator · MIT'}
              </small>
              <div className="links">
                {p.urlEn && (
                  <a target="_blank" rel="noreferrer" href={p['url' + lang]}>
                    {t('Muse gallery', 'Muse 图库')} ↗
                  </a>
                )}
                {p.sourceUrl && (
                  <a target="_blank" rel="noreferrer" href={p.sourceUrl}>
                    {t('Original post', '原帖')} ↗
                  </a>
                )}
                <a href={src} download>
                  {video ? t('Download video', '下载视频') : t('Download image', '下载图片')}
                </a>
              </div>
            </div>
            {gym && (
              <div className="refs">
                <small>{t('Reference frames · download in order', '参考帧 · 按顺序下载')}</small>
                <div>
                  {[1, 2, 3, 4].map((i) => (
                    <a key={i} href={'gym/references/0' + i + '.jpg'} download>
                      <img src={'gym/references/0' + i + '.jpg'} alt="" />
                      {'@Image' + i}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}

function Editor({ base }) {
  const { t, prefs, update, go, label, open, close } = useApp();
  const [title, setTitle] = useState(base ? label(base) : '');
  const [text, setText] = useState(base?.promptEn || '');
  const [zh, setZh] = useState(base?.promptZh || '');
  const [kind, setKind] = useState(base?.kind || 'video');
  const [confirm, ask] = useState(false);
  const editing = base?.personal;
  const cancel = () => (base ? open(base.slug) : close());
  function save(e) {
    e.preventDefault();
    if (!title.trim() || (!text.trim() && !zh.trim())) return;
    const p = {
      slug: editing ? base.slug : 'mine-' + Date.now(),
      titleEn: title.trim(),
      titleZh: title.trim(),
      personal: true,
      modelName: base?.modelName || (kind === 'video' ? 'Muse Video' : 'Muse Image'),
      kind,
      promptEn: text.trim(),
      promptZh: zh.trim(),
      tagsEn: base?.tagsEn || [],
      tagsZh: base?.tagsZh || [],
    };
    if (base?.file)
      for (const k of ['ratio', 'poster', 'duration', 'file', 'w', 'h', 'sourceUrl', 'urlEn', 'urlZh'])
        p[k] = base[k];
    update({ mine: [p, ...prefs.mine.filter((m) => m.slug !== p.slug)] });
    go({ tab: 'mine' });
  }
  function remove() {
    const slug = base.slug;
    update({
      mine: prefs.mine.filter((p) => p.slug !== slug),
      saved: prefs.saved.filter((s) => s !== slug),
      likes: prefs.likes.filter((s) => s !== slug),
    });
    go({ tab: 'mine' });
  }
  return (
    <form className="form" onSubmit={save}>
      <h2 id="dialog-title">
        {editing
          ? t('Edit prompt', '编辑提示词')
          : base
            ? t('Edit a copy', '编辑副本')
            : t('Create prompt', '创建提示')}
      </h2>
      <p>
        {t(
          'Saved to My prompts in this browser. Fill in at least one language.',
          '仅在当前浏览器的“我的提示词”中保存。至少填写一种语言。',
        )}
      </p>
      <label>
        {t('Title', '标题')}
        <input
          type="text"
          required
          maxLength="160"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      {!base?.file && (
        <label>
          {t('Media type', '类型')}
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="video">{t('Video', '视频')}</option>
            <option value="image">{t('Image', '图片')}</option>
          </select>
        </label>
      )}
      <label>
        English
        <textarea rows="6" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label>
        中文
        <textarea rows="5" value={zh} onChange={(e) => setZh(e.target.value)} />
      </label>
      <div className="row">
        {editing && (
          <button type="button" className="danger" onClick={() => (confirm ? remove() : ask(true))}>
            {confirm ? t('Confirm delete', '确认删除') : t('Delete', '删除')}
          </button>
        )}
        <button type="button" className="btn" onClick={cancel}>
          {t('Cancel', '取消')}
        </button>
        <button className="primary" disabled={!title.trim() || (!text.trim() && !zh.trim())}>
          {t('Save prompt', '保存提示词')}
        </button>
      </div>
    </form>
  );
}
function Guide() {
  const { t, prefs, open, go } = useApp();
  return (
    <div className="guide">
      <span className="model">DX Studio</span>
      <h2 id="dialog-title">{t('Data guide', '数据指南')}</h2>
      <p>
        {t(
          'An independent recreation of the Motion Prompts gallery. Search in English or Chinese with the magnifying glass or press / to filter the library. Select a preview to play it and switch prompt languages.',
          '独立复刻的动作提示图库。按 / 或点击放大镜搜索中英文内容。打开预览查看作品，切换提示词语言。',
        )}
      </p>
      <h3>{t('Library', '提示词库')}</h3>
      <p>
        {t(
          'The December 22, 2026 snapshot of Awesome Muse Prompts contains 120 videos and 12 images. Dimensions and durations come from the media files.',
          '2026 年 12 月 22 日的 Awesome Muse Prompts 快照收录了 120 条视频和 12 张图片。尺寸和时长取自媒体文件。',
        )}
      </p>
      <div className="links">
        <a href={repo} target="_blank" rel="noreferrer">
          Awesome Muse Prompts ↗
        </a>
        <a target="_blank" rel="noreferrer" href="./LICENSE-muse.txt">
          MIT
        </a>
      </div>
      <h3>{t('Original posts on X', 'X 原帖')}</h3>
      <div className="links sources">
        <a target="_blank" rel="noreferrer" href="https://x.com/xiaxiaoyubing/status/2135278409286885596">
          {t('Gallery layout', '图库布局')} · @xiaxiaoyubing ↗
        </a>
        <a target="_blank" rel="noreferrer" href="https://x.com/SleepyFishi/status/2135306323135008783">
          {t('Prompt collection', '提示词合集')} · @SleepyFishi ↗
        </a>
        {specials.map((p) => (
          <a key={p.slug} target="_blank" rel="noreferrer" href={p.sourceUrl}>
            {t(p.titleEn, p.titleZh)} · {p.author} ↗
          </a>
        ))}
      </div>
      <h3>{t('Projects', '项目')}</h3>
      <div className="row">
        {specials.map((p) => (
          <button className="btn" key={p.slug} onClick={() => open(p.slug)}>
            {t(p.titleEn, p.titleZh)}
          </button>
        ))}
      </div>
      <h3>{t('Local data', '本地数据')}</h3>
      <p>
        {t(
          'Stars, likes, copy counts and personal prompts stay in this browser. The hosted and offline versions keep separate data. Public links open the original examples without your edits.',
          '收藏、喜欢、复制次数和个人提示词保存在当前浏览器。在线版与离线版分别保存数据。分享链接只会打开原始示例。',
        )}
      </p>
      <div className="row">
        <button className="btn" onClick={() => go({ tab: 'mine' })}>
          {t('My prompts', '我的提示词')}
        </button>
        <button
          className="primary"
          onClick={() => download('my-prompts.json', JSON.stringify(prefs, null, 2), 'application/json')}
        >
          {t('Export my data', '导出我的数据')}
        </button>
      </div>
    </div>
  );
}
createRoot(document.getElementById('app')).render(<App />);
