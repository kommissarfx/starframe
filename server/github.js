import {execFile, spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {promisify} from 'node:util';

const execute = promisify(execFile);
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const deviceTimeout = 15 * 60 * 1000;
const query = `query StarframeStars($after:String) {
  viewer {
    login
    starredRepositories(first:100, after:$after, orderBy:{field:STARRED_AT, direction:DESC}) {
      pageInfo { hasNextPage endCursor }
      nodes {
        databaseId nameWithOwner name description stargazerCount isPrivate
        owner { login }
        primaryLanguage { name }
        repositoryTopics(first:20) { nodes { topic { name } } }
      }
    }
  }
}`;

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function isLocalAppRequest(req) {
  const host = req.headers.host || '';
  return loopback.has(req.socket.remoteAddress)
    && loopback.has(req.socket.localAddress)
    && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)
    && req.headers.origin === 'http://' + host
    && req.headers['x-starframe-request'] === '1'
    && !req.headers.forwarded && !req.headers['x-forwarded-for'];
}

async function github(args, signal) {
  try {
    const {stdout} = await execute('gh', ['api', '--hostname', 'github.com', ...args], {
      timeout: 45000, maxBuffer: 4 * 1024 * 1024, signal,
      env: {...process.env, GH_PROMPT_DISABLED:'1', GH_DEBUG:'', GH_PAGER:''}
    });
    return stdout.trim();
  } catch (error) {
    if (error.code === 'ENOENT') throw new ApiError(503, 'Install GitHub CLI on this computer to connect your account.');
    const detail = error.stderr || '';
    if (/gh auth login|HTTP 401|not logged|requires authentication/i.test(detail)) {
      throw new ApiError(401, 'Sign in to GitHub to continue.');
    }
    if (/rate limit/i.test(detail)) throw new ApiError(429, 'GitHub reached its rate limit. Try refreshing later.');
    throw new ApiError(502, 'GitHub could not complete this request. Check your connection and retry.');
  }
}

export async function starPage(account, after, api = github, signal) {
  if (!account || !/^[\w-]{1,100}$/.test(account) || (after && after.length > 1024)) {
    throw new ApiError(400, 'Invalid import request.');
  }
  const args = ['graphql', '-f', 'query=' + query];
  if (after) args.push('-f', 'after=' + after);
  const {data} = JSON.parse(await api(args, signal));
  const viewer = data.viewer;
  if (viewer.login.toLowerCase() !== account.toLowerCase()) {
    throw new ApiError(409, 'The connected GitHub account changed. Reopen Connect GitHub to import again.');
  }
  const {nodes, pageInfo} = viewer.starredRepositories;
  if (pageInfo.hasNextPage && (!pageInfo.endCursor || pageInfo.endCursor === after)) {
    throw new ApiError(502, 'GitHub returned an incomplete page. Please retry.');
  }
  const repos = nodes.map(r => ({
    id:r.databaseId, fullName:r.nameWithOwner, name:r.name, owner:r.owner.login,
    description:r.description || '', language:r.primaryLanguage?.name || '', stars:r.stargazerCount,
    topics:r.repositoryTopics.nodes.map(n => n.topic.name), private:r.isPrivate
  }));
  return {repos, next:pageInfo.hasNextPage ? pageInfo.endCursor : null};
}

// Only expose the short user-facing code. gh handles the device secret and credential storage.
function startDeviceLogin() {
  const child = spawn('gh', ['auth','login','--hostname','github.com','--git-protocol','https','--web'], {
    stdio:['ignore','pipe','pipe'],
    env:{...process.env, GH_BROWSER:'true', GH_PROMPT_DISABLED:'1', GH_DEBUG:'', NO_COLOR:'1', GH_NO_UPDATE_NOTIFIER:'1'}
  });
  const flow = {id:randomUUID(), state:'starting', code:null, child};
  let output = '';
  function read(chunk) {
    output = (output + chunk.toString()).slice(-1500);
    const match = output.match(/one-time code:\s*([A-Z0-9]{4}-[A-Z0-9]{4})/i);
    if (match) { flow.code = match[1]; flow.state = 'waiting'; output = ''; }
  }
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  child.once('error', () => {flow.state = 'failed';flow.code = null;});
  child.once('close', code => {flow.state = code === 0 ? 'complete' : 'failed';flow.code = null;});
  return flow;
}

export function installGitHub(server) {
  let flow = null;
  let expiry;
  function cancel() {
    clearTimeout(expiry);
    if (flow && !['complete','failed'].includes(flow.state)) flow.child.kill();
    flow = null;
  }
  server.httpServer?.once('close', cancel);
  server.middlewares.use(async (req, res, next) => {
    res.setHeader('X-Frame-Options','DENY');
    if (!req.url?.startsWith('/api/github/')) return next();
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json');
    res.setHeader('X-Content-Type-Options','nosniff');
    const controller = new AbortController();
    res.once('close', () => controller.abort());
    try {
      if (req.method !== 'POST' || !isLocalAppRequest(req)) {
        throw new ApiError(403, 'Open Starframe on this computer to connect GitHub.');
      }
      const {pathname, searchParams} = new URL(req.url, 'http://localhost');
      let result;
      switch (pathname) {
        case '/api/github/account':
          try { result = {account:await github(['user','--jq','.login'], controller.signal)}; }
          catch (err) { if (err.status !== 401) throw err; result = {account:null}; }
          break;
        case '/api/github/stars':
          result = await starPage(searchParams.get('account'), searchParams.get('after'), github, controller.signal);
          break;
        case '/api/github/login':
          if (flow && ['starting','waiting'].includes(flow.state)) throw new ApiError(409,'A sign-in is already in progress. Finish it or cancel it before starting again.');
          cancel();
          flow = startDeviceLogin();
          expiry = setTimeout(cancel, deviceTimeout);
          expiry.unref();
          result = {id:flow.id};
          break;
        case '/api/github/login/status':
        case '/api/github/login/cancel':
          if (!flow || flow.id !== searchParams.get('id')) throw new ApiError(410,'The sign-in expired. Start again.');
          if (pathname.endsWith('/cancel')) {cancel();result = {cancelled:true};}
          else result = {state:flow.state, code:flow.code};
          break;
        default: throw new ApiError(404, 'Unknown GitHub action.');
      }
      if (!res.destroyed) res.end(JSON.stringify(result));
    } catch (err) {
      if (!res.destroyed) {
        res.statusCode = err.status || 500;
        res.end(JSON.stringify({error:err.status ? err.message : 'Could not complete the GitHub request.'}));
      }
    }
  });
}
