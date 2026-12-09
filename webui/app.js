import { createCatalog } from './catalog.js';

const $ = id => document.getElementById(id);
const main = $('content');
const statuses = { done: '已完成', timeout: '超时', error: '异常', running: '运行中' };
const tabs = ['执行记录', '验收结果', '提交差异'];
let runs = [], selected = null, tab = 0, request = 0, activeData = null;
let selectedStep = 0;
let followLive = true;
let detailTag = null, indexRequest = 0;
let boardTask = null;
const openModels = new Set();
const directoryState = new Map();

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children.filter(child => child !== null && child !== undefined));
  return node;
}
function panel(title, ...children) {
  return el('section', 'panel', el('h2', '', title), ...children);
}
function badge(run) { return el('span', 'badge ' + run.status, statuses[run.status]); }
function empty(message) { return el('p', 'empty', message); }
function line(text) { return el('p', 'quiet', text); }
function date(value) {
  return value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '—';
}
function duration(start, end) {
  const seconds = (Date.parse(end) - Date.parse(start)) / 1000;
  return Number.isFinite(seconds) && seconds >= 0 ? seconds < 60 ? seconds.toFixed(1) + ' 秒' : Math.floor(seconds / 60) + ' 分 ' + Math.round(seconds % 60) + ' 秒' : '—';
}
function bytes(value) { return Number.isFinite(value) ? value.toLocaleString('en-US') + ' B' : '—'; }
function reward(value) { return Number.isFinite(value) ? (value * 100).toFixed(3) + '%' : '—'; }
function code(text) { const node = el('pre', '', text); node.tabIndex = 0; return node; }

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('读取失败（' + response.status + '）');
  return response.json();
}
function href(run) { return '/?' + new URLSearchParams({ job: run.job, trial: run.trial }); }
function groupBy(records, key) {
  const groups = new Map();
  for (const record of records) {
    const value = key(record);
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(record);
  }
  return groups;
}

function directoryGroup(level, title, records, path, filtering, children) {
  const key = JSON.stringify(path);
  const summary = el('summary', 'directory-summary', el('span', 'branch-label', title),
    el('span', 'branch-count', records.length + ' 条'));
  const group = el('details', 'directory-branch branch-' + level, summary, el('div', 'branch-children', ...children));
  group.open = filtering || (directoryState.get(key) ?? records.includes(selected));
  summary.addEventListener('click', () => directoryState.set(key, !group.open));
  return group;
}

function runLink(run, title) {
  const link = el('a', 'run-link', el('span', 'run-name', title),
    el('span', 'run-sub', el('span', '', date(run.started)), badge(run)));
  link.href = href(run);
  if (run === selected) link.setAttribute('aria-current', 'true');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, '', href(run));
    selectRun(run);
    if (matchMedia('(max-width:760px)').matches) setDirectory(false);
  });
  const remove = el('button', 'run-remove', '删除');
  remove.type = 'button';
  remove.disabled = !run.finished;
  remove.setAttribute('aria-label', '删除运行 ' + title);
  remove.title = run.finished ? '删除运行' : '运行尚未结束';
  remove.addEventListener('click', async () => {
    if (!confirm('删除运行「' + title + '」？记录将移至 jobs/.trash。')) return;
    remove.disabled = true;
    const message = $('directory-message');
    try {
      const response = await fetch('/api/run' + href(run).slice(1), { method: 'DELETE' });
      if (!response.ok) throw new Error((await response.json()).error);
      indexRequest++;
      runs = runs.filter(item => href(item) !== href(run));
      if (selected && href(selected) === href(run)) {
        history.replaceState(null, '', runs[0] ? href(runs[0]) : '/');
        await selectRun(runs[0]);
      } else renderDirectory();
      message.textContent = '已移至 jobs/.trash';
    } catch (error) {
      message.textContent = error.message || '删除失败';
      remove.disabled = false;
    }
  });
  return el('div', 'run-row', link, remove);
}

function renderDirectory() {
  const query = $('search').value.trim().toLowerCase();
  const visible = runs.filter(run => (!$('status').value || run.status === $('status').value) &&
    (!$('agent').value || run.agent === $('agent').value) &&
    [run.task, run.job, run.trial, run.model, run.agent].join(' ').toLowerCase().includes(query));
  $('count').textContent = visible.length === runs.length ? runs.length + ' 条运行 · Harbor' : visible.length + ' / ' + runs.length + ' 条运行';
  const filtering = Boolean(query || $('status').value || $('agent').value);
  const allJobs = groupBy(runs, run => run.job);
  const jobs = (records, path) => Array.from(groupBy(records, run => run.job), ([job, trials]) => {
    if (trials.length === 1 && allJobs.get(job).length === 1) return runLink(trials[0], job);
    return directoryGroup('job', job, trials, [...path, job], filtering, trials.map(run => runLink(run, run.trial)));
  });
  $('runs').replaceChildren(...Array.from(groupBy(visible, run => run.task), ([task, records]) =>
    directoryGroup('task', task, records, [task], filtering, Array.from(groupBy(records, run => run.agent), ([agent, agentRuns]) => {
      const path = [task, agent];
      const models = Array.from(groupBy(agentRuns, run => run.model), ([model, modelRuns]) => {
        const leaves = jobs(modelRuns, [...path, model]);
        return model ? [directoryGroup('model', model, modelRuns, [...path, model], filtering, leaves)] : leaves;
      });
      return directoryGroup('agent', agent, agentRuns, path, filtering, models.flat());
    }))));
  if (!visible.length) $('runs').append(empty(runs.length ? '没有符合筛选条件的运行。' : '尚无 Harbor 运行记录。'));
}

function renderTrajectory(steps, live) {
  const text = value => typeof value === 'string' ? value : JSON.stringify(value, null, 2) ?? '';
  const role = { user: '任务指令', agent: 'Agent', system: '系统', tool: '工具输出' };
  const heading = step => role[step.source] ?? step.source ?? '步骤';
  const preview = step => step.message?.trim() || step.calls.map(call => call.args?.description || call.args?.command || call.name).join(' · ');
  const filter = el('input', 'trace-filter');
  filter.type = 'search';
  filter.placeholder = '搜索或筛选轨迹步骤';
  filter.setAttribute('aria-label', filter.placeholder);
  const count = el('p', 'quiet');
  const list = el('nav', 'trace-list');
  list.setAttribute('aria-label', '优化轨迹步骤');
  const detail = el('div', 'trace-detail');
  const back = el('button', '', '上一步');
  const next = el('button', '', '下一步');
  const follow = el('button', 'trace-follow', '跟随最新');
  follow.setAttribute('aria-pressed', String(followLive));
  const buttonList = [];
  const searchable = steps.map(step => text(step).toLowerCase());

  function output(result) {
    return el('details', 'panel-body', el('summary', '', result.error ? '工具输出 · 失败' : '工具输出'),
      code(text(result.content) || '输出为空'));
  }

  function show(index) {
    selectedStep = index;
    const step = steps[index];
    back.disabled = index === 0;
    next.disabled = index === steps.length - 1;
    buttonList.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    const content = [el('div', 'panel-body', el('h3', '', '#' + (step.id ?? index + 1) + ' · ' + heading(step)),
      line(date(step.timestamp)))];
    if (step.message?.trim()) content.push(code(step.message));
    const linked = new Set();
    for (const call of step.calls) {
      const block = el('section', 'trace-call', el('h3', 'panel-body', call.name ?? '工具调用'), code(text(call.args)));
      for (const [i, result] of step.results.entries()) if (call.id && result.call === call.id) {
        linked.add(i);
        block.append(output(result));
      }
      content.push(block);
    }
    step.results.forEach((result, i) => { if (!linked.has(i)) content.push(output(result)); });
    detail.replaceChildren(...content);
  }
  steps.forEach((step, i) => {
    const button = el('button', 'trace-step', el('span', 'trace-step-label', '#' + (step.id ?? i + 1) + ' · ' + heading(step)),
      el('span', 'trace-preview', preview(step)));
    button.addEventListener('click', () => {
      setFollow(false);
      show(i);
    });
    buttonList.push(button);
    list.append(button);
  });
  filter.addEventListener('input', event => {
    const query = filter.value.trim().toLowerCase();
    if (event.isTrusted && query) setFollow(false);
    let matches = 0;
    buttonList.forEach((button, i) => {
      button.hidden = !searchable[i].includes(query);
      if (!button.hidden) matches++;
    });
    count.textContent = matches + ' / ' + steps.length + ' 步';
  });
  function move(delta) {
    setFollow(false);
    show(selectedStep + delta);
    if (!buttonList[selectedStep].hidden) buttonList[selectedStep].scrollIntoView({ block: 'nearest' });
  }
  function setFollow(value) {
    followLive = value;
    follow.setAttribute('aria-pressed', String(value));
  }
  follow.addEventListener('click', () => {
    setFollow(!followLive);
    if (followLive) {
      filter.value = '';
      filter.dispatchEvent(new Event('input'));
      show(steps.length - 1);
      list.scrollTop = list.scrollHeight;
    }
  });
  back.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  count.textContent = steps.length + ' 步';
  show(live && followLive ? steps.length - 1 : Math.min(selectedStep, steps.length - 1));
  return el('div', 'columns trace-grid', panel(live ? '实时优化轨迹' : '优化轨迹', el('div', 'panel-body trace-controls', filter, count), list),
    panel('步骤详情', el('div', 'panel-body trace-controls', back, next, live ? follow : null), detail));
}

function finalGame(run, data) {
  const launch = el('button', 'play-launch', '在线试玩');
  launch.type = 'button';
  launch.disabled = !data.playable;
  const note = data.playable ? bytes(data.report.verifiedBytes) + ' · 已通过验收'
    : !run.finished ? '运行结束并通过验收后可试玩' : '此运行没有可试玩的已验收提交';
  launch.addEventListener('click', () => {
    const title = el('h2', '', 'Breakout 试玩');
    title.id = 'play-title';
    const close = el('button', '', '关闭');
    const reset = el('button', '', '重新开始');
    const frame = el('iframe', 'play-frame');
    frame.title = 'Breakout 游戏';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('allow', 'autoplay');
    const url = '/play' + href(run).slice(1);
    const keys = [['ArrowLeft', '左移'], ['ArrowRight', '右移'], ['KeyX', '发球']];
    const input = (gameCode, pressed) => frame.contentWindow?.postMessage({ gameCode, pressed }, '*');
    const controls = el('div', 'play-controls', ...keys.map(([key, label]) => {
      const button = el('button', '', label);
      let started, releaseTimer;
      button.addEventListener('pointerdown', event => {
        button.setPointerCapture(event.pointerId);
        clearTimeout(releaseTimer);
        started = performance.now();
        input(key, true);
      });
      button.addEventListener('lostpointercapture', () => {
        releaseTimer = setTimeout(() => input(key, false), Math.max(0, 80 - (performance.now() - started)));
      });
      button.addEventListener('click', event => {
        if (event.detail !== 0) return;
        input(key, true);
        setTimeout(() => input(key, false), 100);
      });
      return button;
    }));
    const dialog = el('dialog', 'play-dialog', el('div', 'play-toolbar', title, reset, close), frame,
      controls, el('p', 'quiet play-help', '方向键移动挡板，X 键发球。'));
    for (const type of ['keydown', 'keyup']) dialog.addEventListener(type, event => {
      if (!keys.some(([key]) => key === event.code)) return;
      event.preventDefault();
      input(event.code, type === 'keydown');
    });
    dialog.setAttribute('aria-labelledby', title.id);
    frame.src = url;
    reset.addEventListener('click', () => { frame.src = url; });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      dialog.remove();
      const current = main.querySelector('.play-launch');
      if (current && selected && href(selected) === href(run)) current.focus();
    });
    document.body.append(dialog);
    dialog.showModal();
  });
  const icon = el('img', 'play-icon');
  icon.src = '/favicon.png';
  icon.alt = '';
  return panel('Agent 最终版本', el('div', 'panel-body play-summary', icon,
    el('div', '', el('h3', '', 'Breakout'), line(note)), launch));
}

function renderRun(preserve = false) {
  const run = selected;
  const data = activeData;
  const filterValue = preserve ? main.querySelector('.trace-filter')?.value : undefined;
  const filterFocused = preserve && document.activeElement?.matches('.trace-filter');
  const scrollers = '.trace-list, .trace-detail, pre, .table-wrap';
  const offsets = preserve ? Array.from(main.querySelectorAll(scrollers), node => [node.scrollLeft, node.scrollTop]) : [];
  const expanded = preserve ? Array.from(main.querySelectorAll('details'), node => node.open) : [];
  const metric = (label, value, note) => el('div', 'metric', line(label), el('strong', '', value), line(note));
  const heading = el('header', '', el('p', 'crumb', run.task + ' / ' + run.trial),
    el('div', 'title', el('h1', '', run.job), badge(run)), line((run.model || run.agent) + ' · ' + date(run.started)));
  const time = metric('运行耗时', elapsed(run), '从启动到结束');
  time.querySelector('strong').id = 'run-elapsed';
  const metrics = el('div', 'metrics', time,
    metric('已验证卡带', bytes(run.size), '原始 WASM 大小'),
    metric('节省体积', bytes(run.saved), '相对评测基线'),
    metric('Harbor 奖励', reward(run.reward), '节省比例'));
  const tabbar = el('div', 'tabs');
  tabbar.setAttribute('role', 'tablist');
  tabs.forEach((label, i) => {
    const button = el('button', '', label);
    button.setAttribute('role', 'tab');
    button.id = 'view-tab-' + i;
    button.tabIndex = tab === i ? 0 : -1;
    button.setAttribute('aria-controls', 'view-panel');
    button.addEventListener('keydown', event => {
      const movement = { ArrowLeft: -1, ArrowRight: 1 };
      if (!(event.key in movement) && !['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
        : (i + movement[event.key] + tabs.length) % tabs.length;
      tabbar.children[next].click();
    });
    button.setAttribute('aria-selected', String(tab === i));
    button.addEventListener('click', () => {
      tab = i;
      renderRun();
      main.querySelector('[aria-selected=true]').focus();
    });
    tabbar.append(button);
  });
  const body = el('div', '');
  body.setAttribute('role', 'tabpanel');
  body.id = 'view-panel';
  body.setAttribute('aria-labelledby', 'view-tab-' + tab);
  if (!data) body.append(empty('正在读取详情…'));
  else if (data.error) body.append(empty(data.error));
  else if (tab === 0) {
    const phases = [['environment_setup', '环境构建'], ['agent_setup', 'Agent 安装'], ['agent_execution', 'Agent 执行'], ['verifier', '独立验收']];
    const steps = panel('执行阶段', ...phases.map(([key, name]) => el('div', 'panel-body phase', el('strong', '', name),
      el('span', '', duration(data.phases[key]?.started_at, data.phases[key]?.finished_at)))));
    if (data.exception) steps.append(el('div', 'panel-body', el('h3', '', '运行诊断'), line(data.exception)));
    const logs = panel('运行日志', ...data.logs.map(({ path, text }, i) => {
      const item = el('details', 'panel-body', el('summary', '', path), code(text || '日志为空'));
      item.open = i === 0;
      return item;
    }));
    if (!data.logs.length) logs.append(el('div', 'panel-body', line('本次运行没有日志文件。')));
    if (data.steps.length) body.append(renderTrajectory(data.steps, data.liveTrajectory));
    else if (data.liveTrajectory) body.append(empty('等待 Agent 写入实时轨迹…'));
    body.append(el('div', 'columns execution-summary', steps, logs));
  } else if (tab === 1) {
    const report = data.report;
    if (run.task.split('/').at(-1) === 'breakout') body.append(finalGame(run, data));
    if (!report) body.append(empty('本次运行未生成验收报告。'));
    else {
      const suites = Object.entries(report.checks ?? {}).map(([key, suite]) => {
        const label = { development: '公开开发集', acceptance: '固定留出集', build: '构建' }[key] ?? key;
        const rows = (suite.cases ?? []).map(item => el('tr', '', el('td', '', item.name), el('td', '', String(item.frames ?? '—'))));
        return panel(label, el('div', 'panel-body',
          el('h3', '', suite.pass ? '通过' : '未通过'),
          line('规则探针 ' + (suite.probeCases ?? '—') + ' · 宿主重置 ' + (suite.hostResetCases ?? '—'))),
          rows.length ? el('div', 'table-wrap', el('table', '', el('thead', '', el('tr', '', el('th', '', '回放用例'), el('th', '', '帧数'))), el('tbody', '', ...rows))) : code(JSON.stringify(suite, null, 2)));
      });
      body.append(el('div', 'columns', ...suites));
    }
  } else {
    const diff = data.patch === null ? empty('没有可对照的汇编提交。') : data.patch === '' ? empty('提交与当前任务基线一致。') : code('');
    if (data.patch) for (const row of data.patch.trimEnd().split('\n')) {
      diff.append(el('span', row.startsWith('+') ? 'add' : row.startsWith('-') ? 'del' : '', row));
    }
    body.append(panel('当前任务基线 · 提交文件', el('div', 'panel-body', diff)));
  }
  main.replaceChildren(heading, metrics, tabbar, body);
  const filter = main.querySelector('.trace-filter');
  if (filter && filterValue !== undefined) {
    filter.value = filterValue;
    filter.dispatchEvent(new Event('input'));
    if (filterFocused) filter.focus({ preventScroll: true });
  }
  main.querySelectorAll('details').forEach((node, i) => { if (i < expanded.length) node.open = expanded[i]; });
  main.querySelectorAll(scrollers).forEach((node, i) => { if (offsets[i]) [node.scrollLeft, node.scrollTop] = offsets[i]; });
  const traceList = main.querySelector('.trace-list');
  if (traceList && data.liveTrajectory && followLive && !filter?.value) traceList.scrollTop = traceList.scrollHeight;
}
function elapsed(run) {
  return duration(run.started, run.finished ?? (run.status === 'running' ? new Date().toISOString() : null));
}

async function fetchDetail(run, id) {
  const headers = detailTag ? { 'If-None-Match': detailTag } : {};
  const response = await fetch('/api/run' + href(run).slice(1), { headers });
  if (response.status === 304) return false;
  if (!response.ok) throw new Error('读取失败（' + response.status + '）');
  const data = await response.json();
  if (id !== request) return false;
  detailTag = response.headers.get('ETag');
  activeData = data;
  return true;
}

async function selectRun(run) {
  const id = ++request;
  selected = run;
  activeData = null;
  detailTag = null;
  tab = 0;
  selectedStep = 0;
  followLive = true;
  renderDirectory();
  if (!run) { main.replaceChildren(empty('尚无 Harbor 运行记录。运行评测后刷新目录。')); return; }
  renderRun();
  try {
    await fetchDetail(run, id);
    if (id !== request) return;
  } catch (error) {
    if (id !== request) return;
    activeData = { error: error.message };
  }
  renderRun();
}
function setDirectory(open) {
  $('sidebar').hidden = !open;
  $('directory').setAttribute('aria-expanded', String(open));
}
async function loadRuns(fromLocation = false) {
  const id = ++indexRequest;
  const next = await get('/api/runs');
  if (id !== indexRequest) return;
  const changed = JSON.stringify(next) !== JSON.stringify(runs);
  runs = next;
  if (changed) updateAgentFilter();
  const query = new URLSearchParams(location.search);
  const current = fromLocation
    ? runs.find(run => run.job === query.get('job') && run.trial === query.get('trial'))
    : selected && runs.find(run => href(run) === href(selected));
  if (!current || !selected || href(current) !== href(selected)) {
    if (selected || runs.length || fromLocation) await selectRun(current ?? runs[0]);
    return;
  }
  const changedRun = JSON.stringify(current) !== JSON.stringify(selected);
  selected = current;
  if (changed) renderDirectory();
  const runRequest = request;
  const changedDetail = activeData && await fetchDetail(current, runRequest);
  if (runRequest !== request) return;
  if (changedRun || changedDetail) renderRun(true);
  else if ($('run-elapsed')) $('run-elapsed').textContent = elapsed(current);
}

function updateAgentFilter() {
  const value = $('agent').value;
  $('agent').replaceChildren(...['', ...new Set(runs.map(run => run.agent))].map(agent => {
    const option = el('option', '', agent || '全部 Agent');
    option.value = agent;
    return option;
  }));
  $('agent').value = [...$('agent').options].some(option => option.value === value) ? value : '';
}
function renderLeaderboard() {
  const groups = groupBy(runs, run => run.task);
  if (!groups.has(boardTask)) boardTask = [...groups.keys()][0] ?? null;
  const records = groups.get(boardTask) ?? [];
  const valid = records.filter(run => run.model && Number.isFinite(run.reward));
  const models = [...groupBy(valid, run => run.model)].map(([name, samples]) => ({
    name, samples,
    avg: samples.reduce((total, run) => total + run.reward, 0) / samples.length,
    sizes: samples.map(run => run.size).filter(Number.isFinite),
  })).sort((a, b) => b.avg - a.avg || a.name.localeCompare(b.name));

  $('sidebar').hidden = false;
  $('sidebar').classList.add('board-sidebar');
  const refresh = el('button', '', '刷新榜单');
  refresh.addEventListener('click', () => refreshPage());
  const choices = el('nav', 'board-choices');
  choices.setAttribute('aria-label', '排行榜实验组');
  for (const [task, samples] of groups) {
    const button = el('button', 'board-choice', el('strong', '', task), line(samples.length + ' 条运行'));
    button.setAttribute('aria-pressed', String(task === boardTask));
    button.addEventListener('click', () => {
      boardTask = task;
      renderLeaderboard();
      $('sidebar').querySelector('[aria-pressed="true"]')?.focus();
    });
    choices.append(button);
  }
  $('sidebar').replaceChildren(el('div', 'sidebar-head', el('div', 'section-bar', el('h2', '', '实验组'), refresh)), choices);

  const stats = el('div', 'metrics board-metrics', ...[
    ['参评模型', models.length], ['有效实验', valid.length], ['通过体积验收', valid.filter(run => Number.isFinite(run.size)).length],
  ].map(([name, value]) => el('div', 'metric', line(name), el('strong', '', String(value)))));

  let rank = 0;
  const rows = models.map((model, index) => {
    if (index === 0 || model.avg !== models[index - 1].avg) rank = index + 1;
    const key = JSON.stringify([boardTask, model.name]);
    const samples = model.samples.map(run => {
      const link = el('a', 'board-run', el('span', '', run.job), el('span', 'quiet', bytes(run.size) + ' · ' + reward(run.reward)));
      link.href = href(run);
      return link;
    });
    const detail = el('details', 'board-model', el('summary', '', model.name), el('div', 'board-samples', ...samples));
    detail.open = openModels.has(key);
    detail.querySelector('summary').addEventListener('click', () => {
      if (detail.open) openModels.delete(key);
      else openModels.add(key);
    });
    return el('tr', '', el('td', 'board-rank', String(rank)), el('td', 'board-model-cell', detail),
      el('td', 'board-score', reward(model.avg)), el('td', 'board-value', bytes(Math.min(...model.sizes))),
      el('td', 'board-value', String(model.samples.length)));
  });
  if (!rows.length) {
    const cell = el('td', 'quiet', '此实验组暂无带模型名称和有效奖励的运行。');
    cell.colSpan = 5;
    rows.push(el('tr', '', cell));
  }
  const columns = ['排名', '模型 / 实验明细', '平均奖励', '最小卡带', '样本数'].map(label => {
    const th = el('th', '', label);
    th.scope = 'col';
    return th;
  });
  columns[2].setAttribute('aria-sort', 'descending');
  const table = el('table', 'board-table', el('thead', '', el('tr', '', ...columns)), el('tbody', '', ...rows));
  main.replaceChildren(el('header', 'board-heading', el('h1', '', '模型排行'), line(boardTask ?? '暂无实验组')),
    stats, panel('模型成绩', el('div', 'table-wrap', table),
      el('div', 'panel-body', line('按同一实验组的平均有效奖励排序，同分并列。展开模型可查看单次运行。'))));
}

const updateCatalog = location.pathname === '/tasks'
  ? createCatalog(main, $('sidebar'), () => refreshPage())
  : null;

let refreshing = false;
async function refreshPage(fromLocation = false) {
  if (refreshing && !fromLocation) return;
  refreshing = true;
  try {
    if (updateCatalog) updateCatalog(await get('/api/tasks'));
    else if (location.pathname === '/leaderboard') {
      const next = await get('/api/runs');
      if (!main.querySelector('.board-heading') || JSON.stringify(next) !== JSON.stringify(runs)) {
        runs = next;
        renderLeaderboard();
      }
    } else await loadRuns(fromLocation);
    main.setAttribute('aria-busy', 'false');
  } catch (error) {
    const status = $('directory-message');
    if (status && location.pathname === '/') status.textContent = error.message;
    if (main.getAttribute('aria-busy') === 'true') main.replaceChildren(empty(error.message));
  } finally {
    refreshing = false;
  }
}

for (const anchor of document.querySelectorAll('.topbar nav a')) if (anchor.pathname === location.pathname) anchor.setAttribute('aria-current', 'page');
if (location.pathname === '/') {
  $('directory').hidden = false;
  setDirectory(!matchMedia('(max-width:760px)').matches);
  $('directory').addEventListener('click', () => setDirectory($('sidebar').hidden));
  $('refresh').addEventListener('click', () => refreshPage());
  for (const field of ['status', 'agent', 'search']) $(field).addEventListener('input', renderDirectory);
  addEventListener('popstate', () => refreshPage(true));
}
await refreshPage(true);
setInterval(() => { if (!document.hidden) void refreshPage(); }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refreshPage(); });
