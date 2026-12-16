const STORAGE_KEY = ['cc-playground', 'points-v1'].join('-');
const LIMIT = 100;
interface Award { key: string; game: string; points: number; at: string }
interface Ledger { version: 1; points: number; awards: Award[]; updatedAt: string }
function read(): Ledger {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as Partial<Ledger> | null;
    if (value?.version === 1 && Number.isSafeInteger(value.points) && Array.isArray(value.awards)) return { version: 1, points: Math.max(0, value.points!), awards: value.awards, updatedAt: value.updatedAt || '' };
  } catch { /* Storage may be unavailable. */ }
  return { version: 1, points: 0, awards: [], updatedAt: '' };
}
function day(date: Date): string { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
function paint(panel: HTMLElement): void {
  const points = read().points;
  panel.innerHTML = `<strong>⭐ 当前积分：${points}</strong><span>折合 ¥${(points / 100).toFixed(2)}</span><details><summary>积分规则</summary><p>每完成一局至少获得 10 积分；每款游戏按 UTC+8 自然日最多获得 100 积分。每累计 100 积分记为 1 元价值，仅作本地记录，不支持提现或兑换。积分仅保存在本设备当前浏览器；清理浏览器数据或更换设备、浏览器后无法读取。</p></details>`;
  panel.setAttribute('aria-label', `当前积分 ${points}`);
}
export function mountPointsPanel(gameId: string): void {
  let panel = document.querySelector<HTMLElement>('.cc-points-panel');
  if (!panel) {
    panel = document.createElement('aside');
    panel.className = 'cc-points-panel';
    panel.dataset.game = gameId;
    const style = document.createElement('style');
    style.textContent = '.cc-points-panel{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;margin:.5rem auto;padding:.65rem .85rem;border:1px solid #e7d9bb;border-radius:14px;background:#fffaf0;color:#493d2b;font:500 14px/1.4 system-ui,sans-serif;max-width:1100px;box-sizing:border-box}.cc-points-panel strong{font-size:1rem}.cc-points-panel details{flex-basis:100%;font-size:.82rem}.cc-points-panel summary{cursor:pointer;width:max-content}.cc-points-panel p{margin:.35rem 0 0}.cc-points-panel span{opacity:.8}';
    document.head.append(style);
    const header = document.querySelector<HTMLElement>('header, .masthead, .topbar, .head, .header');
    if (header) header.insertAdjacentElement('afterend', panel);
    else (document.querySelector<HTMLElement>('#app') || document.body).prepend(panel);
  }
  paint(panel);
}
export function awardGamePoints(gameId: string, runId: string): boolean {
  if (!runId) return false;
  try {
    const ledger = read();
    const key = `${gameId}:${runId}`;
    if (ledger.awards.some(award => award.key === key)) return false;
    const today = day(new Date());
    const earned = ledger.awards.filter(award => award.game === gameId && day(new Date(award.at)) === today).reduce((sum, award) => sum + award.points, 0);
    if (earned >= LIMIT) return false;
    const now = new Date().toISOString();
    ledger.awards.push({ key, game: gameId, points: 10, at: now });
    const next: Ledger = { version: 1, points: ledger.points + 10, awards: ledger.awards, updatedAt: now };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    document.querySelectorAll<HTMLElement>('.cc-points-panel').forEach(paint);
    return true;
  } catch { return false; }
}
window.addEventListener('storage', event => { if (event.key === STORAGE_KEY) document.querySelectorAll<HTMLElement>('.cc-points-panel').forEach(paint); });
