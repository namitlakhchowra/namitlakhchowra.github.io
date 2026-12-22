(() => {
  const article = document.querySelector('article');
  const headings = [...article.querySelectorAll('h2')];
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  const menu = document.createElement('details');
  menu.className = 'contents';
  menu.innerHTML = '<summary>Contents</summary><nav aria-label="On this page"></nav>';
  const links = headings.map(heading => {
    if (!heading.id) heading.id = heading.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    const a = document.createElement('a');
    a.href = '#' + heading.id;
    a.textContent = heading.textContent;
    a.onclick = () => { menu.open = false; };
    menu.lastChild.append(a);
    return a;
  });
  document.body.append(progress, menu);
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.firstChild.focus();
    }
  });

  function update() {
    const remaining = article.getBoundingClientRect().bottom - innerHeight;
    const fraction = remaining <= 0 ? 1 : scrollY / (scrollY + remaining);
    progress.style.transform = 'scaleX(' + fraction + ')';
    const current = remaining <= 0 ? headings.length - 1 :
      headings.findLastIndex(h => h.getBoundingClientRect().top <= innerHeight * .25);
    links.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  new ResizeObserver(update).observe(article);
  update();

  const demo = article.querySelector('[data-demo]');
  if (!demo) return;
  const type = demo.dataset.demo;
  const controls = {
    policy: ['Expected reward', 'Action A earns 1 point and B earns 0. Change the probability of A.', ['P(A)', 0, 1, .01, .6]],
    clip: ['PPO clipping', 'Compare the two terms for one action with ε = 0.2. PPO takes the smaller value.', ['Ratio', .5, 1.5, .01, 1.3], ['Advantage', -2, 2, .1, 1]],
    group: ['Group advantages', 'Change any reward to see how all four advantages respond.', ...[1,0,1,1].map((r,i) => ['Reward ' + (i+1), 0, 1, .1, r])]
  };
  const [title, intro, ...fields] = controls[type];
  demo.innerHTML = '<strong>' + title + '</strong><p>' + intro + '</p>' +
    fields.map(([name,min,max,step,value]) =>
      `<label>${name}<input type="range" min="${min}" max="${max}" step="${step}" value="${value}"><span></span></label>`
    ).join('') + '<div aria-live="polite"></div>';
  const inputs = [...demo.querySelectorAll('input')];
  function bar(label, value, max, signed = true) {
    const width = Math.abs(value) / max * (signed ? 50 : 100);
    const left = (signed ? 50 : 0) - (value < 0 ? width : 0);
    return `<div class="metric">${label}<span class="track" style="--zero:${signed ? 50 : 0}%"><i style="left:${left}%;width:${width}%"></i></span>${value.toFixed(2)}</div>`;
  }
  function render() {
    const values = inputs.map(input => {
      input.nextElementSibling.textContent = input.valueAsNumber.toFixed(2);
      return input.valueAsNumber;
    });
    const [x,a] = values;
    let result;
    if (type === 'policy') {
      result = bar('P(A)', x, 1, false) + bar('P(B)', 1-x, 1, false) +
        'J = ' + x.toFixed(2) + ' × 1 + ' + (1-x).toFixed(2) + ' × 0 = ' + x.toFixed(2);
    } else if (type === 'clip') {
      const clipped = Math.max(.8, Math.min(1.2, x)) * a;
      result = bar('Ratio × A', x*a, 3) + bar('Clipped × A', clipped, 3) +
        'Objective = ' + Math.min(x*a, clipped).toFixed(2);
    } else {
      const mean = values.reduce((sum,v) => sum+v, 0) / values.length;
      const sd = Math.sqrt(values.reduce((sum,v) => sum+(v-mean)**2, 0) / values.length);
      result = values.map((v,i) => bar('A' + (i+1), sd ? (v-mean)/sd : 0, 2)).join('') +
        (sd ? 'Mean ' + mean.toFixed(2) + ' · Standard deviation ' + sd.toFixed(2) : 'Equal rewards give no learning signal. All advantages are set to zero.');
    }
    demo.lastChild.innerHTML = result;
  }
  demo.oninput = render;
  demo.hidden = false;
  render();
})();
