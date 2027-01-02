'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const pressed = (button, value) => button.setAttribute('aria-pressed', String(value));
let saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem('anlumao-tools') || '[]'));
} catch {}
$('#total').textContent = saved.size;

if ($('#directory')) {
  const cards = all('article');
  const search = $('input[type=search]');
  const filters = all('[data-group]');
  let group = 0;
  function render() {
    const query = search.value.toLowerCase().trim();
    let count = 0;
    for (const card of cards) {
      const id = card.dataset.id;
      const marked = saved.has(id);
      pressed(card.querySelector('button'), marked);
      const matches = group === -1 ? marked : !group || Math.floor(id / 3) + 1 === group;
      const content = card.textContent + ' ' + card.closest('section').querySelector('h3').textContent;
      card.hidden = !matches || !content.toLowerCase().includes(query);
      if (!card.hidden) count++;
    }
    all('.group').forEach(section => section.hidden = !section.querySelector('article:not([hidden])'));
    filters.forEach((button, i) => pressed(button, group === i));
    $('.bar h2').textContent = group === -1 ? 'Saved Tools' : query ? 'Search Results' : group ? 'Writing Tools' : 'All Writing Tools';
    $('.bar span').textContent = count + (count === 1 ? ' tool' : ' tools');
    $('#empty').hidden = count > 0;
    $('#empty p').textContent = group === -1 && !saved.size ? 'Bookmark a tool to keep it here.' : 'No matching tools. Try a shorter search.';
    $('#total').textContent = saved.size;
    $('.saved').classList.toggle('active', group === -1);
  }
  function changeGroup(next) {
    group = next;
    search.value = '';
    if (group !== -1 && location.hash === '#saved') history.replaceState(null, '', '#directory');
    render();
  }
  filters.forEach((button,i) => button.onclick = () => changeGroup(i));
  $('#empty button').onclick = () => changeGroup(0);
  cards.forEach(card => card.querySelector('button').onclick = () => {
    const id = card.dataset.id;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try { localStorage.setItem('anlumao-tools', JSON.stringify([...saved])); } catch {}
    render();
  });
  search.oninput = () => {
    group = 0;
    if (location.hash === '#saved') history.replaceState(null, '', location.pathname);
    render();
  };
  $('form').onsubmit = event => {
    event.preventDefault();
    render();
    $('#directory').scrollIntoView();
  };
  const views = all('.views button');
  views.forEach((button,i) => button.onclick = () => {
    $('.results').classList.toggle('list', i === 1);
    views.forEach(item => pressed(item, item === button));
  });
  const navigate = () => {
    changeGroup(location.hash === '#saved' ? -1 : 0);
    if (group === -1) $('#directory').scrollIntoView();
  };
  window.addEventListener('hashchange', navigate);
  $('.saved').onclick = () => {
    if (location.hash === '#saved') navigate();
  };
  $('nav a[href$="#directory"]').onclick = () => changeGroup(0);
  navigate();
  all('details').forEach(item => item.ontoggle = () => {
    if (item.open) all('details').forEach(other => { if (other !== item) other.open = false; });
  });
}

if ($('#tool')) {
  const tool = $('#tool'), draft = $('#draft'), result = $('#result'), options = $('#options');
  const words = text => text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’-][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu) || [];
  const modes = {3:['UPPERCASE','lowercase','Title Case'],4:['A–Z','Z–A','Reverse'],5:['Bullets','Numbers']};
  const rates = {9:225,10:150};
  let mode = 0;
  function calculate() {
    const id = +tool.value;
    const text = draft.value;
    const tokens = words(text);
    const lines = text.split('\n');
    const lengths = text.split(/[.!?]+/).map(s => words(s).length).filter(Boolean);
    switch (id) {
      case 0: return tokens.length+' words\n'+lengths.length+' sentences\n'+(text.trim() ? text.trim().split(/\n\s*\n/).length : 0)+' paragraphs';
      case 1: return [...text].length+' characters\n'+[...text.replace(/\s/g,'')].length+' without spaces';
      case 2: {
        const counts = new Map();
        for (const token of tokens) {
          const key = token.toLowerCase();
          counts.set(key,(counts.get(key)||0)+1);
        }
        return [...counts].sort((a,b)=>b[1]-a[1]).map(([word,n])=>word+' × '+n).join('\n');
      }
      case 3: return mode === 0 ? text.toUpperCase() : mode === 1 ? text.toLowerCase() : text.toLowerCase().replace(/(^|\s)(\p{L})/gu, s=>s.toUpperCase());
      case 4:
        if (mode < 2) lines.sort((a,b)=>a.localeCompare(b,'en',{numeric:true,sensitivity:'base'}));
        return (mode ? lines.reverse() : lines).join('\n');
      case 5: return lines.filter(line=>line.trim()).map((line,i)=>(mode ? (i+1)+'. ' : '• ')+line.trim()).join('\n');
      case 6: return lines.map(line=>line.trim().replace(/\s+/g,' ')).join('\n');
      case 7: return [...new Set(lines)].join('\n');
      case 8: return text.trim().split(/\n\s*\n/).map(p=>p.replace(/\s*\n\s*/g,' ')).join('\n\n');
      case 9: case 10: {
        const seconds = Math.ceil(tokens.length * 60 / rates[id]);
        return Math.floor(seconds/60)+' min '+seconds%60+' sec\n'+tokens.length+' words at '+rates[id]+' words per minute';
      }
      case 11: return 'Average: '+(tokens.length/(lengths.length||1)).toFixed(1)+' words\nLongest: '+lengths.reduce((a,b)=>Math.max(a,b),0)+' words';
    }
  }
  function update() {
    $('#message').textContent = '';
    result.textContent = calculate();
    $('#apply').hidden = tool.value < 3 || tool.value > 8 || !result.textContent;
    $('#copy').disabled = !result.textContent;
  }
  function choose() {
    const id = +tool.value;
    $('#name').textContent = tool.selectedOptions[0].textContent;
    options.replaceChildren();
    mode = 0;
    if (modes[id]) modes[id].forEach((label,i)=>{
      const button = document.createElement('button');
      button.textContent = label;
      pressed(button,i===0);
      button.onclick = () => {
        mode = i;
        all('#options button').forEach(item=>pressed(item,item===button));
        update();
      };
      options.append(button,' ');
    });
    if (rates[id]) {
      options.innerHTML = '<div role="tablist" aria-label="Timing mode"></div><label>Words per minute · <strong></strong><input type="range" min="60" max="450" step="5"></label>';
      [9,10].forEach(n=>{
        const tab = document.createElement('button');
        tab.setAttribute('role','tab');
        tab.setAttribute('aria-selected',n===id);
        tab.setAttribute('aria-controls','result');
        tab.tabIndex = n===id ? 0 : -1;
        tab.innerHTML = '<img width="19" height="19" alt="" src="./_assets/'+(n===9?'read':'speak')+'.svg">'+(n===9?'Reading':'Speaking');
        tab.onclick = () => location.hash = 'tool-'+n;
        tab.onkeydown = e => {
          if (['ArrowLeft','ArrowRight'].includes(e.key)) {
            e.preventDefault();
            location.hash = 'tool-'+(19-n);
          }
        };
        $('[role=tablist]').append(tab,' ');
      });
      const range = $('input[type=range]');
      range.value = rates[id];
      range.oninput = () => {
        rates[id] = +range.value;
        $('#options strong').textContent = range.value;
        update();
      };
      range.oninput();
    }
    update();
  }
  function openTool() {
    const focusTab = document.activeElement.matches('[role=tab]');
    const id = Number(location.hash.slice(6));
    tool.value = Number.isInteger(id) && tool.options[id] ? id : 0;
    choose();
    if (focusTab) $('[aria-selected=true]').focus();
  }
  tool.onchange = () => location.hash = 'tool-'+tool.value;
  window.addEventListener('hashchange',openTool);
  draft.oninput = update;
  $('#sample').onclick = () => {
    draft.value = 'At dawn the ferry crossed the bay. A gull followed in its wake.\n\nBy noon the bay was still again.';
    update();
  };
  $('#clear').onclick = () => { draft.value = ''; update(); draft.focus(); };
  $('#apply').onclick = () => { draft.value = result.textContent; update(); };
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(result.textContent);
      $('#message').textContent = 'Copied to clipboard.';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(result);
      $('#message').textContent = 'Result selected. Use your device’s Copy command.';
    }
  };
  openTool();
}
