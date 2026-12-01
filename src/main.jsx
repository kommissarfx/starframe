import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowLeft, ArrowRight, ChevronDown, Folder, Github, Pencil, Plus, Search, Trash2, UserRound} from 'lucide-react';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource-variable/dm-sans/wght.css';
import {demoKey, exampleLibrary, loadInitial, loadLibrary, storeLibrary} from './catalog';
import {refreshLibrary} from './library';
import {CollectionCard, Hero, IconButton, Modal, RepoCard, RepoGrid, SectionTitle} from './components';
import {CollectionDialog, ImportDialog, RepoDialog, SearchDialog} from './dialogs';
import {GitHubConnection} from './GitHubConnection';
import './style.css';

const nav = [['browse','Browse'],['stars','All stars'],['collections','Collections']];
function routeFromHash() {
  const path = location.hash.slice(1);
  return /^(browse|stars|collections|collection\/[\w-]+)$/.test(path) ? path : 'browse';
}
function App() {
  const [{account:libraryKey,library},setLibrary] = useState(loadInitial);
  const [route,setRoute] = useState(routeFromHash);
  const [modal,setModal] = useState(null);
  const [notice,setNotice] = useState('');
  useEffect(() => {
    const follow = () => {setRoute(routeFromHash());setModal(null);window.scrollTo(0,0);};
    window.addEventListener('hashchange',follow);
    return () => window.removeEventListener('hashchange',follow);
  },[]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(timer);
  },[notice]);
  useEffect(() => {
    const search = e => {
      if (!modal && e.key === '/' && !['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) {
        e.preventDefault(); setModal({type:'search'});
      }
    };
    window.addEventListener('keydown',search);
    return () => window.removeEventListener('keydown',search);
  },[modal]);
  const {repos,collections} = library;
  const isSignedInLibrary = libraryKey.startsWith('github:');
  const account = isSignedInLibrary ? libraryKey.slice(7) : libraryKey;
  const isExample = account === demoKey;
  const collection = collections.find(c => route === 'collection/' + c.id);
  const routeKey = route.startsWith('collection/') ? 'collections' : route;
  const featured = isExample ? [repos[6],repos[0],repos[2]].filter(Boolean) : repos.slice(0,3);
  function go(path) { setModal(null);location.hash = path; }
  function commit(name,next) {
    try { storeLibrary(name,next); }
    catch { throw new Error('Could not save this library. Check browser storage space and permissions.'); }
    setLibrary({account:name,library:next});
  }
  function saveCollections(next) {
    try {
      commit(libraryKey,{...library,collections:next});
      if (collection && !next.some(c => c.id === collection.id)) go('collections');
      setModal(null);setNotice('Collections saved');
    } catch (err) {setNotice(err.message);}
  }
  function imported(name,items,signedIn = false) {
    const key = signedIn ? 'github:' + name : name;
    const previous = loadLibrary(key) || (signedIn ? loadLibrary(name) : null);
    commit(key,refreshLibrary(previous,items));
    go('browse');setNotice('Imported ' + items.length + (signedIn ? ' stars from @' : ' public stars from @') + name);
  }
  const showImport = () => setModal({type:'connect'});
  const open = repo => setModal({type:'repo',repo});
  const collect = repo => setModal({type:'collect',repo});
  const newCollection = () => setModal({type:'new'});
  const browseStars = <button className="secondary" onClick={() => go('stars')}>Browse all stars <ArrowRight size={15}/></button>;
  const importButton = <button className="primary" onClick={showImport}><Github size={16}/>Import stars</button>;
  function collectionCards(items) {
    return <div className="collection-grid">{items.map(c => <CollectionCard key={c.id} collection={c} open={() => go('collection/' + c.id)}/>)}</div>;
  }
  return <>
    <header><div className="topbar"><a className="wordmark" href="#browse" aria-label="Starframe home">STARFRAME</a>
      <nav aria-label="Library navigation">{nav.map(([id,label]) => <a key={id} href={'#' + id} className={routeKey === id ? 'selected' : ''} aria-current={routeKey === id ? 'page' : undefined}>{label}</a>)}</nav>
      <div className="header-tools"><IconButton label="Search stars" onClick={() => setModal({type:'search'})}><Search size={20}/></IconButton><span className="divider"/>
        <button className="header-import" onClick={showImport} aria-label="Connect GitHub"><Github size={17}/><span>Connect GitHub</span></button><span className="divider"/>
        <button className="profile" aria-label="Library profile" onClick={() => setModal({type:'profile'})}>{isExample ? <UserRound size={15}/> : account.slice(0,1).toUpperCase()}<ChevronDown size={11}/></button>
      </div>
    </div></header>
    <main>
    {route === 'browse' && <>
      {featured.length ? <Hero key={account} items={featured} open={open} collect={collect}/> : <section className="empty"><h1>No stars yet</h1><p>Refresh after starring a repository, or import another account.</p>{importButton}</section>}
      <div className="content browse-content">
        {!!repos.length && <section><SectionTitle title="Recently starred" action="View all" onAction={() => go('stars')}/><div className="shelf">{repos.slice(0,5).map(r => <RepoCard key={r.id} repo={r} open={open}/>)}</div></section>}
        <section><SectionTitle title="Browse collections" action={collections.length ? 'View all' : 'New collection'} onAction={collections.length ? () => go('collections') : newCollection}/>
          {collections.length ? collectionCards(collections.slice(0,3)) : <div className="empty"><Folder/><p>Group repositories by project or topic.</p><button className="secondary" onClick={newCollection}><Plus size={15}/>New collection</button></div>}
        </section>
      </div>
    </>}
    {route === 'stars' && <div className="content page"><p className="library-label">{isExample ? 'Example library' : '@' + account}</p><h1>All stars <small>{repos.length}</small></h1>
      <RepoGrid key={account} repos={repos} open={open} emptyAction={importButton}/></div>}
    {routeKey === 'collections' && (collection ? <div className="content page">
      <button className="text-btn back" onClick={() => go('collections')}><ArrowLeft size={15}/>Collections</button>
      <div className="page-head"><h1>{collection.name} <small>{collection.members.length}</small></h1><div className="actions"><IconButton label="Rename collection" onClick={() => setModal({type:'rename'})}><Pencil size={17}/></IconButton>
      <IconButton label="Delete collection" onClick={() => setModal({type:'delete'})}><Trash2 size={17}/></IconButton></div></div>
      <RepoGrid key={collection.id} repos={repos.filter(r => collection.members.includes(r.id))} open={open} emptyAction={browseStars}/>
    </div> : <div className="content page"><p className="library-label">{isExample ? 'Example library' : '@' + account}</p><div className="page-head"><h1>Collections <small>{collections.length}</small></h1><button className="primary" onClick={newCollection}><Plus size={16}/>New collection</button></div>
      {collections.length ? collectionCards(collections) : <div className="empty"><Folder/><h3>Your collections will appear here</h3><p>Create a collection, then add repositories from All stars.</p></div>}</div>)}
    </main>
    <footer><span className="footer-brand">STARFRAME</span><button onClick={() => setModal({type:'profile'})}>{isExample ? 'Example library' : '@' + account}<ChevronDown size={12}/></button></footer>
    {modal?.type === 'connect' && <GitHubConnection onImport={imported} close={() => setModal(null)} publicImport={() => setModal({type:'import'})}/>}
    {modal?.type === 'import' && <ImportDialog account={account} onImport={imported} close={() => setModal(null)}/>}
    {modal?.type === 'repo' && <RepoDialog repo={modal.repo} collect={() => collect(modal.repo)} close={() => setModal(null)}/>}
    {modal?.type === 'search' && <SearchDialog repos={repos} open={open} close={() => setModal(null)}/>}
    {['new','collect','rename'].includes(modal?.type) && <CollectionDialog collections={collections} current={modal.type === 'rename' ? collection : null} repo={modal.repo} close={() => setModal(null)} save={saveCollections}/>}
    {modal?.type === 'delete' && collection && <Modal title="Delete collection?" close={() => setModal(null)}><p>Delete “{collection.name}” from this browser? Its repositories will still be in All stars.</p><div className="dialog-actions"><button className="secondary" onClick={() => setModal(null)}>Cancel</button><button className="danger" onClick={() => saveCollections(collections.filter(c => c.id !== collection.id))}>Delete collection</button></div></Modal>}
    {modal?.type === 'profile' && <Modal title={isExample ? 'Example library' : '@' + account} close={() => setModal(null)}><p>{isExample ? 'You are browsing an example library. Import your GitHub username to organize your own stars.' : 'Your library contains ' + repos.length + (isSignedInLibrary ? ' stars imported from your signed-in GitHub account. Connect again to refresh.' : ' public stars. Import this username again to refresh.')}</p>
      {library.synced && <p className="detail-path">Last imported {new Date(library.synced).toLocaleString()}</p>}
      <div className="dialog-actions">{!isExample && <button className="secondary" onClick={() => {try {commit(demoKey,loadLibrary(demoKey) || exampleLibrary); go('browse');} catch(err) {setNotice(err.message);}}}>Example library</button>}{importButton}</div></Modal>}
    <div className={'toast' + (notice ? ' visible' : '')} role="status">{notice}</div>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
