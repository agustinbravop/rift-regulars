import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { compile } from 'svelte/compiler';
import { filterRecentPlayers, parseRecentPlayers, rememberPlayer, type RecentPlayer } from '../src/lib/recent-players.ts';

const player = (id: string, name = id): RecentPlayer => ({
  account: { puuid: id, gameName: name, tagLine: 'TAG' }, platform: 'LA2'
});

test('remembers every successful lookup without a five-player limit, newest first', () => {
  let players: RecentPlayer[] = [];
  for (let i = 0; i < 100; i++) players = rememberPlayer(players, player(String(i)));
  assert.equal(players.length, 100);
  assert.equal(players[0].account.puuid, '99');
  assert.equal(players.at(-1)?.account.puuid, '0');
  assert.deepEqual(parseRecentPlayers(JSON.stringify(players)), players);
});

test('deduplicates by PUUID and server, updates changed names, and preserves other entries', () => {
  const original = [player('one'), { ...player('one'), platform: 'EUW1' as const }, player('two')];
  const updated = rememberPlayer(original, player('one', 'New name'));
  assert.equal(updated.length, 3);
  assert.equal(updated[0].account.gameName, 'New name');
  assert.equal(updated[1].platform, 'EUW1');
  assert.equal(original[0].account.gameName, 'one');
});

test('filters all saved players by name or tag without changing their recent order', () => {
  const players = [player('one', 'Agus Brr'), player('two', 'Other')];
  players[1].account.tagLine = 'EUW';
  assert.deepEqual(filterRecentPlayers(players, '  AGUS '), [players[0]]);
  assert.deepEqual(filterRecentPlayers(players, '#euw'), [players[1]]);
  assert.deepEqual(filterRecentPlayers(players, ''), players);
  assert.deepEqual(filterRecentPlayers(players, 'missing'), []);
});

test('empty storage is accepted, corrupt or duplicate entries are rejected', () => {
  assert.deepEqual(parseRecentPlayers(null), []);
  for (const raw of ['broken', '{}', '[null]', JSON.stringify([{
    account: player('one').account, platform: '__proto__'
  }]), JSON.stringify([player('one'), player('one')])]) {
    assert.throws(() => parseRecentPlayers(raw));
  }
});

test('landing shows up to four recent cards in one row without changing dropdown suggestions', async () => {
  const source = await readFile('src/lib/components/PlayerSearch.svelte', 'utf8');
  assert.deepEqual(compile(source, { filename: 'PlayerSearch.svelte', generate: 'server', runes: true }).warnings, []);
  assert.match(source, /#if !compact && recentPlayers\.length > 0/);
  assert.match(source, /<FeaturedCarousel recent accounts=\{recentPlayers\.slice\(0, 4\)\.map/);
  assert.match(source, /if \(player\) void openRecent\(player\)/);
  const cards = await readFile('src/lib/components/FeaturedCarousel.svelte', 'utf8');
  assert.match(cards, /recent \? 'Recent searches' : 'Or explore your favorite streamer’s account'/);
  assert.match(cards, /recent \? \[accounts\.slice\(0, 4\)\]/);
  assert.match(cards, /\.recent \.featured-list \{ flex-wrap: nowrap;[^}]*overflow-x: auto/);
  assert.match(cards, /\.featured-section \{[^}]*margin: 1\.5rem auto 0/);
  assert.match(cards, /h2 \{ margin-bottom: 1rem/);
  assert.match(cards, /event\.preventDefault\(\);\s*onselect\(account\.id\)/);
  assert.match(source, /suggestions = \$derived\(filterRecentPlayers\(recentPlayers, riotId\)\)/);
  assert.match(source, /#each suggestions as player/);
  assert.match(source, /<p class="recent-players-heading">Recent searches<\/p>/);
  assert.match(source, /<ul aria-label="Recent searches">/);
  assert.doesNotMatch(source, /Previously found|<style>/);
  assert.match(source, /onremove=\{id => \{[\s\S]*?if \(player\) void removeRecent\(player\)/);
  assert.match(cards, /<\/a>[\s\S]*?#if recent && onremove\}[\s\S]*?<Button[^>]*size="icon-sm"/);
  assert.match(cards, /aria-label=\{`Remove \$\{account\.riotId\} from recent searches`\}/);
  assert.match(cards, /onclick=\{\(\) => onremove\?\.\(account\.id\)\}/);
  assert.match(cards, /text-muted-foreground opacity-0 group-hover\/card:opacity-100 group-focus-within\/card:opacity-100 \[@media\(hover:none\)\]:opacity-100/);
  assert.match(cards, /\.removable:is\(:hover, :focus-within\) a\.featured-card,\s*li:is\(:hover, :focus-within\) :global\(\.recent-remove\) \{ transform: translateY\(-2px\)/);
  const landing = await readFile('src/routes/+page.svelte', 'utf8');
  assert.match(landing, /<PlayerSearch \/>[\s\S]*?<FeaturedCarousel/);
});
