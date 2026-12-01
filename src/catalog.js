import examples from './example.json';

export const demoKey = '$example';
const identity = {
  'facebook/react': ['React', 'react'],
  'react/react': ['React', 'react'],
  'vercel/next.js': ['Next.js', 'next'],
  'supabase/supabase': ['Supabase', 'supabase'],
  'tailwindlabs/tailwindcss': ['Tailwind CSS', 'tailwind'],
  'mrdoob/three.js': ['three.js', 'three'],
  'vitejs/vite': ['Vite', 'vite'],
  'withastro/astro': ['Astro', 'astro']
};
export const titleOf = repo => identity[repo.fullName.toLowerCase()]?.[0] || repo.name;
export const artOf = repo => identity[repo.fullName.toLowerCase()]?.[1];
export const landscapes = ['forest', 'architecture', 'dunes'];
export const artUrl = key => '/art/' + key + '.webp';
export const count = n => Intl.NumberFormat('en', {notation:'compact', maximumFractionDigits:1}).format(n).toLowerCase();

const demoCollections = [
  ['web', 'Web development', [0, 1, 6]],
  ['tools', 'Frontend tools', [2, 3, 5]],
  ['graphics', '3D & graphics', [4]]
];
export const exampleLibrary = {
  repos: examples, collections: demoCollections.map(([id, name, indices], i) => ({
    id, name, art: landscapes[i], members: indices.map(index => examples[index].id)
  }))
};

const prefix = 'starframe:v1:';
export function loadLibrary(account) {
  const stored = localStorage.getItem(prefix + 'library:' + account);
  if (stored) {
    const library = JSON.parse(stored);
    if (!Array.isArray(library.repos) || !Array.isArray(library.collections)) throw new Error('Could not read the stored library.');
    return library;
  }
  return account === demoKey ? exampleLibrary : null;
}
export function loadInitial() {
  try {
    const account = localStorage.getItem(prefix + 'account') || demoKey;
    const library = loadLibrary(account);
    if (library) return {account, library};
  } catch { /* The example library can be browsed with storage disabled. */ }
  return {account: demoKey, library: exampleLibrary};
}
export function storeLibrary(account, library) {
  localStorage.setItem(prefix + 'library:' + account, JSON.stringify(library));
  localStorage.setItem(prefix + 'account', account);
}
