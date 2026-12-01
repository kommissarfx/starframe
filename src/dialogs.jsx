import React, {useEffect, useRef, useState} from 'react';
import {Check, ExternalLink, Folder, Github, LoaderCircle, Plus, Search, Star} from 'lucide-react';
import {artUrl, count, demoKey, landscapes, titleOf} from './catalog';
import {fetchStars, normalizeUsername} from './library';
import {Modal, Poster} from './components';

export function ImportDialog({account, close, onImport}) {
  const [username, setUsername] = useState(account === demoKey ? '' : account);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(0);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError('');
    try {
      const name = normalizeUsername(username);
      const task = new AbortController();
      controller.current = task;
      setBusy(true);
      setLoaded(0);
      const repos = await fetchStars(name, fetch, task.signal, setLoaded);
      if (!task.signal.aborted) onImport(name, repos);
    } catch (err) {
      if (!controller.current?.signal.aborted) {
        setError(err instanceof TypeError ? 'Could not reach GitHub. Check your connection and retry.' : err.message);
      }
    } finally { setBusy(false); }
  }
  return <Modal title="Import GitHub stars" close={close}>
    <p>Enter a GitHub username to import its public starred repositories. Your collections are saved in this browser.</p>
    <form onSubmit={submit}><label className="field">GitHub username<input autoFocus value={username} onChange={e => setUsername(e.target.value)} placeholder="octocat" required maxLength={41} disabled={busy} autoCapitalize="none" spellCheck={false}/></label>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-actions"><button className="secondary" type="button" onClick={close}>Cancel</button><button className="primary" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin"/> : <Github size={16}/>} {busy ? 'Importing ' + loaded + '…' : 'Import stars'}</button></div>
    </form>
  </Modal>;
}

export function RepoDialog({repo, close, collect}) {
  return <Modal title={titleOf(repo)} close={close}><Poster repo={repo}/>
    <p className="detail-path">{repo.fullName}</p><p>{repo.description || 'No description provided.'}</p>
    <div className="detail-stats"><span><Star size={15}/>{count(repo.stars)} stars</span>{repo.language && <span><i/>{repo.language}</span>}</div>
    <div className="topics">{repo.topics.slice(0,7).map(t => <span key={t}>{t}</span>)}</div>
    <div className="dialog-actions"><button className="secondary" onClick={collect}><Plus size={16}/>Collection</button><a className="primary" href={'https://github.com/' + repo.fullName} target="_blank" rel="noreferrer">Open on GitHub <ExternalLink size={15}/></a></div>
  </Modal>;
}

export function CollectionDialog({repo, current, collections, close, save}) {
  const [list, setList] = useState(collections);
  const [name, setName] = useState(current?.name || '');
  const [error, setError] = useState('');
  function add(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return setError('Enter a collection name.');
    if (list.some(c => c.id !== current?.id && c.name.toLowerCase() === clean.toLowerCase())) return setError('A collection with that name already exists.');
    if (current) return save(list.map(c => c.id === current.id ? {...c, name:clean} : c));
    const item = {id:crypto.randomUUID(), name:clean, art:landscapes[list.length % 3], members:repo ? [repo.id] : []};
    const next = [...list, item];
    if (!repo) return save(next);
    setList(next); setName(''); setError('');
  }
  function toggle(id) {
    setList(list.map(c => c.id !== id ? c : {...c, members:c.members.includes(repo.id) ? c.members.filter(i => i !== repo.id) : [...c.members, repo.id]}));
  }
  return <Modal title={repo ? 'Add to collection' : current ? 'Rename collection' : 'New collection'} close={close}>
    {repo && <><p>Choose collections for <b>{titleOf(repo)}</b>.</p><div className="choices">{list.map(c => <label className="choice" key={c.id}>
      <img src={artUrl(c.art)} alt=""/><span>{c.name}</span><input type="checkbox" checked={c.members.includes(repo.id)} onChange={() => toggle(c.id)}/>
    </label>)}</div></>}
    <form onSubmit={add}><label className="field">{repo ? 'Create a collection' : 'Collection name'}<div className="inline-input"><input autoFocus={!repo} placeholder="Collection name" value={name} onChange={e => setName(e.target.value)} maxLength={60} required/>
      {repo && <button className="secondary" aria-label="Create and select collection"><Plus size={17}/></button>}</div></label>
      {error && <p role="alert" className="error">{error}</p>}
      {!repo && <div className="dialog-actions"><button type="button" className="secondary" onClick={close}>Cancel</button><button className="primary">{current ? 'Save name' : 'Create collection'}</button></div>}
    </form>
    {repo && <div className="dialog-actions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={() => save(list)}><Check size={16}/>Save collections</button></div>}
  </Modal>;
}

export function SearchDialog({repos, close, open}) {
  const [query,setQuery] = useState('');
  const list = repos.filter(r => [r.fullName,titleOf(r),r.description,r.language,...r.topics].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <Modal title="Search your stars" close={close}><label className="search-box"><Search size={17}/><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Repository, language, or topic…" aria-label="Search your stars"/></label>
    <div className="search-results">{list.slice(0,60).map(r => <button key={r.id} onClick={() => open(r)}><Folder size={17}/><span><b>{titleOf(r)}</b><small>{r.fullName}</small></span><span className="star-count"><Star size={12}/>{count(r.stars)}</span></button>)}</div>
    {!list.length && <p>No repositories match your search.</p>}{list.length > 60 && <p>Showing 60 matches. Type more to narrow your search.</p>}
  </Modal>;
}
