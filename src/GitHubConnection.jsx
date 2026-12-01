import React, {useEffect, useRef, useState} from 'react';
import {ExternalLink, Github, LoaderCircle} from 'lucide-react';
import {Modal} from './components';

async function request(action, params = {}, signal) {
  const url = '/api/github/' + action + '?' + new URLSearchParams(params);
  const response = await fetch(url, {method:'POST', headers:{'X-Starframe-Request':'1'}, signal, cache:'no-store'});
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error('Open the local Starframe server to use GitHub sign-in.');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'GitHub could not complete this request.');
  return data;
}

export function GitHubConnection({close, publicImport, onImport}) {
  const [account,setAccount] = useState(null);
  const [phase,setPhase] = useState('checking');
  const [deviceCode,setDeviceCode] = useState('');
  const [error,setError] = useState('');
  const [count,setCount] = useState(0);
  const lifetime = useRef(null);
  const flow = useRef(null);

  function fail(err) {
    if (!lifetime.current?.signal.aborted) {
      setError(err.message || 'Could not connect to GitHub.');
      setPhase('error');
    }
  }
  async function identify(signal) {
    const data = await request('account', {}, signal);
    if (!signal.aborted) {setAccount(data.account);setPhase('ready');}
  }
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    identify(controller.signal).catch(fail);
    return () => {
      controller.abort();
      if (flow.current) request('login/cancel',{id:flow.current}).catch(() => {});
    };
  }, []);

  async function login() {
    setError('');setDeviceCode('');setPhase('authorizing');
    const {signal} = lifetime.current;
    try {
      const {id} = await request('login', {});
      if (signal.aborted) {await request('login/cancel',{id});return;}
      flow.current = id;
      while (!signal.aborted) {
        const status = await request('login/status',{id},signal);
        if (status.state === 'complete') {
          flow.current = null;
          await identify(signal);
          return;
        }
        if (status.state === 'failed') throw new Error('GitHub sign-in was declined or could not finish. Please try again.');
        if (status.code) setDeviceCode(status.code);
        await new Promise(resolve => setTimeout(resolve,1500));
      }
    } catch (err) {fail(err);}
  }
  async function importStars() {
    const {signal} = lifetime.current;
    setError('');setPhase('importing');setCount(0);
    try {
      const items = new Map();
      let after = '';
      do {
        const page = await request('stars', {account, after}, signal);
        for (const repo of page.repos) items.set(repo.id,repo);
        setCount(items.size);
        after = page.next;
      } while (after && !signal.aborted);
      if (!signal.aborted) onImport(account.toLowerCase(), [...items.values()], true);
    } catch (err) {fail(err);}
  }

  return <Modal title="Connect GitHub" close={close}>
    {phase === 'authorizing' ? <>
      <p>Approve GitHub CLI on GitHub to connect this computer. Return here after authorization.</p>
      {deviceCode ? <><p className="device-code">{deviceCode}</p><a className="primary" href="https://github.com/login/device" target="_blank" rel="noreferrer">Open GitHub <ExternalLink size={15}/></a></> : <p role="status">Starting GitHub sign-in…</p>}
    </> : <>
      {phase === 'checking' ? <p role="status">Checking GitHub on this computer…</p> :
        <p>{account ? <>Signed in as <strong>@{account}</strong> on this computer.</> : 'Sign in with GitHub to import your own starred repositories.'} Starframe saves the stars your account can access, including private repository details, in this browser.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="connection-actions">
        <button className="primary" disabled={['checking','importing'].includes(phase)} onClick={account ? importStars : login}>
          {phase === 'importing' ? <LoaderCircle size={16} className="spin"/> : <Github size={16}/>}
          {phase === 'importing' ? 'Importing ' + count + '…' : account ? 'Import my stars' : 'Sign in with GitHub'}
        </button>
        {account && phase !== 'importing' && <button className="text-btn" onClick={login}>Sign in with another account</button>}
      </div>
    </>}
    <div className="dialog-actions"><button className="text-btn" onClick={publicImport}>Import a public username instead</button><button className="secondary" onClick={close}>Cancel</button></div>
  </Modal>;
}
