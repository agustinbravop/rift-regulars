<script lang="ts">
  import { navigating } from '$app/state';
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';
  import X from '@lucide/svelte/icons/x';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import SummonerPortrait from './SummonerPortrait.svelte';
  import { streamerBadge } from '#lib/featured.ts';
  import { playerUrl } from '#lib/player-url.ts';

  type AccountCard = {
    id: string; streamer: string; riotId: string | null; icon?: number; matches: number | null
  };
  let { accounts, recent = false, onselect, onremove }: {
    accounts: AccountCard[]; recent?: boolean; onselect?: (id: string) => void; onremove?: (id: string) => void
  } = $props();
  const loadingPath = $derived(navigating.to?.url.pathname);
  const rows = $derived(recent ? [accounts.slice(0, 4)] : [
    accounts.slice(0, 5),
    accounts.slice(5)
  ]);
</script>

{#snippet card(account: AccountCard)}
  {@const gameName = account.riotId?.split('#')[0] ?? account.streamer}
  {@const tag = account.riotId?.split('#')[1]}
  {@const badge = streamerBadge(account.streamer, gameName)}
  <div class="featured-portrait">
    <SummonerPortrait icon={account.icon} name={gameName} />
    {#if account.riotId && loadingPath === playerUrl(account.riotId)}
      <span class="featured-loading" aria-hidden="true"><LoaderCircle class="size-6 animate-spin motion-reduce:animate-none" /></span>
    {/if}
  </div>
  <div class="featured-details">
    <p class="featured-name" title={account.riotId ?? gameName}>{gameName}{#if tag}<span class="player-tag">#{tag}</span>{/if}</p>
    {#if badge}
      <span class="featured-badge">
        <Badge variant="secondary" class="max-w-full" title={badge}><span class="truncate">{badge}</span></Badge>
      </span>
    {/if}
  </div>
{/snippet}

<section class="featured-section" class:recent aria-labelledby={recent ? 'recent-title' : 'featured-title'}>
  <h2 id={recent ? 'recent-title' : 'featured-title'}>{recent ? 'Recent searches' : 'Or explore your favorite streamer’s account'}</h2>
  <div class="featured-rows">
    {#each rows as row, rowIndex}
      <ul class="featured-list"
        aria-label={recent ? 'Recent searches' : `Featured player histories, row ${rowIndex + 1}`}>
        {#each row as account (account.id)}
          <li class="group/card" class:removable={recent && !!onremove}>
            {#if account.riotId && account.matches !== null}
              <a class="featured-card" href={playerUrl(account.riotId)}
                aria-busy={loadingPath === playerUrl(account.riotId)}
                aria-disabled={loadingPath === playerUrl(account.riotId)}
                onclick={(event) => {
                  if (loadingPath === playerUrl(account.riotId!) && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) event.preventDefault();
                  if (!event.defaultPrevented && onselect && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                    event.preventDefault();
                    onselect(account.id);
                  }
                }}
              >{@render card(account)}</a>
            {:else}
              <div class="featured-card" role="link" aria-disabled="true">{@render card(account)}</div>
            {/if}
            {#if recent && onremove}
              <Button variant="ghost" size="icon-sm" class="recent-remove absolute right-0.5 top-0.5 text-muted-foreground opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100 [@media(hover:none)]:opacity-100"
                aria-label={`Remove ${account.riotId} from recent searches`}
                onclick={() => onremove?.(account.id)}>
                <X aria-hidden="true" />
              </Button>
            {/if}
          </li>
        {/each}
      </ul>
      {/each}
  </div>
  <span class="sr-only" role="status">{#if accounts.some(account => account.riotId && loadingPath === playerUrl(account.riotId))}Loading player profile…{/if}</span>
</section>

<style>
  .featured-section { width: 100%; min-width: 0; margin: 1.5rem auto 0; text-align: left; }
  h2 { margin-bottom: 1rem; font-size: 1rem; font-weight: 400; text-align: center; }
  .featured-rows { display: flex; flex-direction: column; gap: 1.5rem; }
  .featured-list { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.5rem; list-style: none; }
  .recent .featured-list { flex-wrap: nowrap; justify-content: safe center; overflow-x: auto; padding: 4px; margin: -4px; }
  li { flex: 0 0 auto; width: max-content; max-width: 100%; position: relative; }
  .featured-card { display: flex; align-items: center; gap: .75rem; min-height: 6rem; height: 100%; padding: .75rem 1rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); text-decoration: none; }
  .featured-portrait { position: relative; flex-shrink: 0; }
  .featured-loading { position: absolute; inset: 0; display: grid; place-items: center; border-radius: inherit; background: color-mix(in oklch, var(--card), transparent 20%); color: var(--primary); }
  a.featured-card[aria-busy="true"] { border-color: var(--primary); background: color-mix(in oklch, var(--card), var(--foreground) 4%); cursor: progress; }
  .featured-card :global(.summoner-portrait[data-slot="avatar"]) { width: 56px; height: 56px; flex-shrink: 0; }
  .featured-card :global(.summoner-portrait img) { width: 100%; height: 100%; object-fit: cover; }
  .featured-details { position: relative; min-width: 0; font-size: .95rem; line-height: 1.35; }
  .featured-badge { position: absolute; inset-inline-start: 0; bottom: calc(100% + .35rem); max-width: 100%; }
  .featured-badge :global([data-slot="badge"]) { background: #ffbc70; color: #2b1a08; border-color: transparent; }
  a.featured-card { transition: transform 160ms ease, background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease; }
  a.featured-card:hover,
  a.featured-card:focus-visible { transform: translateY(-2px); background: color-mix(in oklch, var(--card), var(--foreground) 4%); border-color: var(--primary); box-shadow: 0 5px 14px rgb(0 0 0 / .22); }
  a.featured-card:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
  a.featured-card:active { transform: translateY(1px) scale(.99); background: color-mix(in oklch, var(--card), black 10%); border-color: var(--primary); box-shadow: inset 0 2px 4px rgb(0 0 0 / .18); transition-duration: 80ms; }
  .removable:is(:hover, :focus-within) a.featured-card,
  li:is(:hover, :focus-within) :global(.recent-remove) { transform: translateY(-2px); }
  :global(.recent-remove) { transition: transform 160ms ease, opacity 160ms ease, background-color 160ms ease; }
  .featured-name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; font-weight: 600; white-space: nowrap; }
  .featured-name .player-tag { font-weight: 400; }
  @media (prefers-reduced-motion: reduce) {
    a.featured-card { transition: none; }
    a.featured-card:hover,
    a.featured-card:focus-visible,
    a.featured-card:active { transform: none; }
    .removable:is(:hover, :focus-within) a.featured-card,
    li:is(:hover, :focus-within) :global(.recent-remove) { transform: none; }
    :global(.recent-remove) { transition: none; }
  }
</style>
