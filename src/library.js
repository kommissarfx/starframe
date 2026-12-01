export function normalizeUsername(value) {
  const name = value.trim().replace(/^@/, '').toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(name)) {
    throw new Error('Enter a GitHub username, such as octocat.');
  }
  return name;
}

export function compactRepo(repo) {
  return {
    id: repo.id,
    fullName: repo.full_name,
    name: repo.name,
    owner: repo.full_name.split('/')[0],
    description: repo.description || '',
    language: repo.language || '',
    stars: repo.stargazers_count,
    topics: repo.topics || []
  };
}

export async function fetchStars(username, request = fetch, signal, onProgress = () => {}) {
  const account = normalizeUsername(username);
  const items = new Map();
  let page = 1;
  while (true) {
    const url = new URL('https://api.github.com/users/' + account + '/starred');
    url.search = new URLSearchParams({per_page: 100, page, sort: 'created', direction: 'desc'});
    const response = await request(url, {signal, headers: {Accept: 'application/vnd.github+json'}});
    if (response.status === 404) throw new Error('GitHub could not find that username.');
    if ([403, 429].includes(response.status)) {
      throw new Error('GitHub limited this request. Please try importing again later.');
    }
    if (!response.ok) throw new Error('GitHub could not load these stars. Please retry.');
    for (const repo of await response.json()) items.set(repo.id, compactRepo(repo));
    onProgress(items.size);
    if (!/rel="next"/.test(response.headers.get('link') || '')) break;
    page += 1;
  }
  return [...items.values()];
}

export function refreshLibrary(existing, repos) {
  const current = new Set(repos.map(r => r.id));
  const collections = (existing?.collections || []).map(c => ({
    ...c, members: c.members.filter(id => current.has(id))
  }));
  return {repos, collections, synced: new Date().toISOString()};
}
