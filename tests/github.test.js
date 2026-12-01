import test from 'node:test';
import assert from 'node:assert/strict';
import {isLocalAppRequest, starPage} from '../server/github.js';

const local = {
  socket:{remoteAddress:'127.0.0.1', localAddress:'127.0.0.1'},
  headers:{host:'127.0.0.1:4173', origin:'http://127.0.0.1:4173', 'x-starframe-request':'1'}
};
test('GitHub actions require the local app origin and a local connection', () => {
  assert.equal(isLocalAppRequest(local),true);
  for (const overrides of [{origin:'http://localhost:8000'},{host:'example.org'},{origin:undefined},{'x-starframe-request':undefined},{'x-forwarded-for':'192.0.2.1'}]) {
    assert.equal(isLocalAppRequest({...local,headers:{...local.headers,...overrides}}),false);
  }
  assert.equal(isLocalAppRequest({...local,socket:{...local.socket,remoteAddress:'192.0.2.1'}}),false);
});

const page = {nodes:[{
  databaseId:42, name:'test', nameWithOwner:'reader/test', owner:{login:'reader'},
  stargazerCount:2, isPrivate:true, repositoryTopics:{nodes:[]}
}],pageInfo:{hasNextPage:true,endCursor:'next-page'}};
function response(login, starredRepositories = page) {
  return JSON.stringify({data:{viewer:{login,starredRepositories}}});
}
test('authenticated pages preserve repository IDs, visibility and continuation', async () => {
  const result = await starPage('reader','previous',async args => {
    assert.ok(args.includes('after=previous'));
    return response('Reader');
  });
  assert.equal(result.next,'next-page');
  assert.deepEqual(result.repos[0],{id:42,fullName:'reader/test',name:'test',owner:'reader',description:'',language:'',stars:2,topics:[],private:true});
});

test('a changed account cannot populate the previous account library', async () => {
  await assert.rejects(starPage('reader',null,async () => response('other')), {status:409});
});
test('an incomplete continuation fails the import', async () => {
  await assert.rejects(starPage('reader','next-page',async () => response('reader')), {status:502});
});
