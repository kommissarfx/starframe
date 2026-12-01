import React, {useEffect, useRef, useState} from 'react';
import {ArrowRight, BookOpen, ChevronLeft, ChevronRight, Folder, Layers, Plus, Search, Sparkles, Star, X} from 'lucide-react';
import {artOf, artUrl, count, landscapes, titleOf} from './catalog';

export function IconButton({label, children, ...props}) {
  return <button type="button" className="icon-btn" title={label} aria-label={label} {...props}>{children}</button>;
}

export function Modal({title, close, children}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    document.body.classList.add('modal-open');
    return () => { el.close(); document.body.classList.remove('modal-open'); };
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={e => {e.preventDefault(); close();}}
    onClick={e => {if (e.target === ref.current) {
      const rect = ref.current.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close();
    }}}>
    <div className="modal-top"><h2>{title}</h2><IconButton label="Close dialog" onClick={close}><X/></IconButton></div>
    {children}
  </dialog>;
}

export function Poster({repo}) {
  const art = artOf(repo);
  const fallback = !art || art === 'astro';
  return <div className={'poster' + (fallback ? ' type-poster' : '')}>
    <img src={artUrl(art || landscapes[repo.id % 3])} alt="" loading="lazy"/>
    {fallback && <strong>{titleOf(repo)}</strong>}
  </div>;
}

export function RepoCard({repo, open}) {
  return <button className="repo-card" onClick={() => open(repo)} aria-label={'View ' + repo.fullName}>
    <Poster repo={repo}/>
    <strong className="repo-name">{titleOf(repo)}</strong>
    <div className="repo-meta"><span className="owner">{repo.fullName}</span><span className="star-count"><Star size={12}/>{count(repo.stars)}</span></div>
  </button>;
}

export function CollectionCard({collection, open}) {
  const {name, art, members} = collection;
  return <button className="collection-card" onClick={open}>
    <img src={artUrl(art || 'forest')} alt="" loading="lazy"/>
    <div className="collection-overlay"><Layers size={17}/><strong>{name}</strong><span>{members.length} {members.length === 1 ? 'repository' : 'repositories'}</span></div>
    <ArrowRight className="collection-arrow" size={19}/>
  </button>;
}

export function Hero({items, open, collect}) {
  const [index, setIndex] = useState(0);
  const current = index % items.length;
  const repo = items[current];
  const isAstro = repo.fullName.toLowerCase() === 'withastro/astro';
  const art = ['astro', 'forest', 'dunes'][current];
  const summary = isAstro ? 'The web framework for content-driven websites.' : repo.description;
  return <section className="hero" aria-label="Featured repositories" style={{backgroundImage:'url(' + artUrl(art) + ')'}}>
    <div className="hero-inner">
      <div className="feature-label"><Sparkles size={15} fill="currentColor"/> Featured repository</div>
      <h1 title={titleOf(repo)}>{titleOf(repo)}</h1>
      <div className="hero-byline">{repo.owner} <span>/</span> {repo.name}</div>
      <p>{summary || 'Explore this starred repository on GitHub.'}</p>
      <div className="actions"><button className="primary" onClick={() => open(repo)}><BookOpen size={17}/>View repository</button>
        <button className="secondary" onClick={() => collect(repo)}><Plus size={18}/>Collection</button></div>
    </div>
    {items.length > 1 && <div className="hero-pager">
      <IconButton label="Previous featured repository" onClick={() => setIndex((current - 1 + items.length) % items.length)}><ChevronLeft size={17}/></IconButton>
      <span>{String(current + 1).padStart(2, '0')} <i>/</i> {String(items.length).padStart(2, '0')}</span>
      <IconButton label="Next featured repository" onClick={() => setIndex((current + 1) % items.length)}><ChevronRight size={17}/></IconButton>
    </div>}
  </section>;
}

export function SectionTitle({title, action, onAction}) {
  return <div className="section-title"><h2>{title}</h2>{action && <button className="text-btn" onClick={onAction}>{action}<ArrowRight size={15}/></button>}</div>;
}

export function RepoGrid({repos, open, emptyAction}) {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('');
  const [sort, setSort] = useState('recent');
  const [limit, setLimit] = useState(40);
  const list = repos.filter(r => (!language || r.language === language) &&
    [r.fullName, titleOf(r), r.description, r.language, ...r.topics].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  if (sort === 'popular') list.sort((a,b) => b.stars - a.stars);
  if (sort === 'name') list.sort((a,b) => titleOf(a).localeCompare(titleOf(b)));
  return <>
    <div className="filters"><label className="search-box"><Search size={17}/><input aria-label="Filter repositories" placeholder="Search repositories…" value={query} onChange={e => {setQuery(e.target.value); setLimit(40);}}/></label>
      <select aria-label="Programming language" value={language} onChange={e => setLanguage(e.target.value)}><option value="">All languages</option>{[...new Set(repos.map(r => r.language).filter(Boolean))].sort().map(l => <option key={l}>{l}</option>)}</select>
      <select aria-label="Sort repositories" value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Recently starred</option><option value="popular">Most stars</option><option value="name">Name A–Z</option></select>
    </div>
    {list.length ? <div className="repo-grid">{list.slice(0,limit).map(r => <RepoCard key={r.id} repo={r} open={open}/>)}</div>
      : <div className="empty"><Folder/><h3>{repos.length ? 'No matching repositories' : 'No repositories yet'}</h3>{repos.length ? <button className="secondary" onClick={() => {setQuery('');setLanguage('');}}>Clear filters</button> : emptyAction}</div>}
    {list.length > limit && <button className="secondary load-more" onClick={() => setLimit(limit + 40)}>Show more</button>}
  </>;
}
