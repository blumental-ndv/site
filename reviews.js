// Публичный вывод отзывов из локального JSON. Supabase для посетителей не используется.
(() => {
  const months = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  function dateValue(value) {
    const m=String(value||"").match(/^(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+(\d{4})$/i);
    return m ? Number(m[3])*10000+(months.indexOf(m[2].toLowerCase())+1)*100+Number(m[1]) : 0;
  }
  function isRecentReview(value, today = new Date()) {
    const key = dateValue(value);
    if (!key) return false;
    const year = Math.floor(key / 10000);
    const month = Math.floor(key / 100) % 100 - 1;
    const day = key % 100;
    const published = new Date(year, month, day);
    if (published.getDate() !== day || published > today) return false;

    // Если такого дня в граничном месяце нет, берём последний день месяца.
    const start = new Date(today.getFullYear(), today.getMonth() - 2, 1);
    const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    start.setDate(Math.min(today.getDate(), lastDay.getDate()));
    return published >= start;
  }

  function createReviewCard(p) {
    const card=document.createElement("article"); card.className="review-card";
    const y=String(p.date||"").match(/(20\d{2})/); card.dataset.year=y?y[1]:"Без даты";
    const content=document.createElement("div"),stars=document.createElement("div"); stars.className="review-stars";
    const rating=Math.max(1,Math.min(5,Number(p.rating)||5)); stars.textContent="★".repeat(rating)+"☆".repeat(5-rating);
    if (isRecentReview(p.date)) {
      const badge = document.createElement("span");
      badge.className = "review-badge";
      badge.textContent = "новый отзыв";
      stars.append(badge);
    }
    const quote=document.createElement("p"); quote.className="review-text"; quote.textContent=p.text||""; content.append(stars,quote);
    const details=document.createElement("div"),author=document.createElement("strong"); author.className="review-author"; author.textContent=p.author||"Клиент";
    const meta=document.createElement("span"); meta.className="review-meta"; meta.textContent=[p.source||"Клиент",p.date].filter(Boolean).join(", "); details.append(author,meta);
    // При повторном экспорте из Supabase поле ссылки может снова оказаться пустым.
    const original = p.author === 'Елизавета Л.' && p.date === '7 августа 2026' &&
      p.source === 'Яндекс.Карты' ? "https://yandex.ru/maps/org/37728408368/reviews/?reviews%5BpublicId%5D=hjq8vanpn6m1pq7wzz4cpujjm0" : '';
    const sourceUrl = p.source_url || original;
    if (sourceUrl) {
      let url;
      try { url = new URL(sourceUrl); } catch { /* Отзыв останется без ссылки. */ }
      if (url && ['https:', 'http:'].includes(url.protocol)) {
        const link = document.createElement('a');
        link.className = 'review-link';
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const source = new Map([
          ['yandex.ru', ['yandex.ico', 'Яндекс Карты']],
          ['2gis.ru', ['2gis.png', '2ГИС']],
          ['monopolist-ndv.ru', ['monopolist.ico', 'Монополист']]
        ]).get(url.hostname.replace(/^www\./, ''));
        if (source) {
          const icon = new Image(16, 16);
          icon.src = source[0];
          icon.alt = '';
          link.append(icon, source[1] + ' ↗');
          link.setAttribute('aria-label', 'Открыть источник отзыва — ' + source[1]);
        } else {
          link.textContent = (p.source || 'Источник отзыва') + ' ↗';
        }
        details.append(link);
      }
    }
    card.append(content,details); return card;
  }
  function reviewLabel(n) {
    const forms = {one: 'отзыв', few: 'отзыва', many: 'отзывов'};
    return n + ' ' + forms[new Intl.PluralRules('ru').select(n)];
  }

  function setupPage(list, reviews) {
    const cards = Array.from(list.children);
    const tools = document.getElementById('review-tools');
    tools.hidden = false;
    const scores = reviews.map(r => Number(r.rating)).filter(v => v >= 1 && v <= 5);
    if (scores.length) {
      const avg = scores.reduce((sum, v) => sum + v, 0) / scores.length;
      tools.querySelector('#score').textContent = avg.toFixed(1).replace('.', ',');
      tools.querySelector('#score-stars').textContent = '★'.repeat(Math.floor(avg));
    }
    tools.querySelector('#total').textContent = reviewLabel(cards.length) + ' на сайте';
    const sources = new Map();
    const observer = new ResizeObserver(entries => {
      for (const {target} of entries) {
        if (target.clientHeight && target.classList.contains('compact')) {
          target.nextElementSibling.hidden = target.scrollHeight <= target.clientHeight + 1;
        }
      }
    });
    cards.forEach((card, i) => {
      const link = card.querySelector('.review-link');
      const source = link?.textContent.replace(' ↗', '') || reviews[i].source || 'Другие';
      card.dataset.source = source;
      if (!sources.get(source)) sources.set(source, link?.querySelector('img'));
      const author = card.querySelector('.review-author');
      const date = card.querySelector('.review-meta');
      date.textContent = reviews[i].date || '';
      const stars = card.querySelector('.review-stars');
      const badge = stars.querySelector('.review-badge');
      const head = document.createElement('header');
      head.append(author);
      if (badge) head.append(badge);
      stars.append(date);
      card.prepend(head);
      const text = card.querySelector('.review-text');
      text.id = 'text-' + i;
      text.classList.add('compact');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'review-toggle';
      button.hidden = true;
      button.setAttribute('aria-controls', text.id);
      button.setAttribute('aria-expanded', 'false');
      button.textContent = 'Читать полностью ↓';
      text.after(button);
      button.onclick = () => {
        const closed = text.classList.toggle('compact');
        button.textContent = closed ? 'Читать полностью ↓' : 'Свернуть ↑';
        button.setAttribute('aria-expanded', String(!closed));
        if (closed && card.getBoundingClientRect().top < document.querySelector('.reviews-sticky-bar').offsetHeight) {
          card.scrollIntoView({block:'start'});
        }
      };
      observer.observe(text);
    });

    const selected = {year: '', source: ''};
    function filter() {
      let count = 0;
      for (const card of cards) {
        card.hidden = Boolean((selected.year && card.dataset.year !== selected.year) ||
          (selected.source && card.dataset.source !== selected.source));
        if (!card.hidden) count++;
      }
      tools.querySelector('#results').textContent = count ? 'Показано ' + count + ' из ' + cards.length :
        'Нет отзывов. Выберите другой год или источник.';
    }
    function group(id, key, values, all) {
      const row = tools.querySelector(id);
      for (const value of ['', ...values]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'reviews-year-link';
        button.setAttribute('aria-pressed', String(!value));
        const icon = key === 'source' && sources.get(value);
        if (icon) button.append(icon.cloneNode());
        button.append(value || all);
        if (key === 'source') {
          const n = cards.filter(c => !value || c.dataset.source === value).length;
          const count = document.createElement('span');
          count.textContent = n;
          button.append(count);
        }
        button.onclick = () => {
          selected[key] = value;
          for (const sibling of row.children) sibling.setAttribute('aria-pressed', String(sibling === button));
          filter();
        };
        row.append(button);
      }
    }
    group('#sources', 'source', sources.keys(), 'Все');
    group('#years', 'year', new Set(cards.map(c => c.dataset.year)), 'Все годы');
    filter();
    const top = document.getElementById('to-top');
    const updateTop = () => { top.hidden = window.scrollY < window.innerHeight; };
    window.addEventListener('scroll', updateTop, {passive:true});
    updateTop();
    top.onclick = () => {
      tools.querySelector('button').focus({preventScroll:true});
      window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    };
  }
  function compactReview(card) {
    const quote = card.querySelector('.review-text');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'review-toggle';
    toggle.hidden = true;
    quote.after(toggle);

    const dialog = document.getElementById('full-review');
    if (!dialog?.showModal) return toggle.remove();
    quote.classList.add('compact');
    toggle.textContent = 'Читать полностью →';
    toggle.setAttribute('aria-haspopup', 'dialog');
    toggle.onclick = () => {
      const body = dialog.querySelector('.review-body');
      body.replaceChildren(...Array.from(card.children, child => child.cloneNode(true)));
      body.querySelector('.review-toggle').remove();
      body.querySelector('.review-text').classList.remove('compact');
      dialog.showModal();
      body.scrollTop = 0;
    };
    function measure() {
      toggle.hidden = quote.scrollHeight <= quote.clientHeight + 1;
    }
    measure();
    new ResizeObserver(measure).observe(quote);
    document.fonts.ready.then(measure);
  }

  async function loadReviews() {
    const full=document.querySelector(".all-reviews-grid"),home=document.querySelector(".reviews-grid"); if(!full&&!home)return;
    try {
      const response=await fetch("reviews.json",{cache:"no-cache"}); if(!response.ok)throw new Error("HTTP "+response.status);
      const raw=await response.json(); const reviews=(Array.isArray(raw)?raw:[]).filter(x=>x&&x.author&&x.text).sort((a,b)=>dateValue(b.date)-dateValue(a.date));
      if(full){full.replaceChildren(...reviews.map(createReviewCard));if(!reviews.length){const p=document.createElement("p");p.className="review-meta";p.textContent="Пока нет опубликованных отзывов.";full.append(p);}else if (document.getElementById("review-tools")) setupPage(full, reviews);}
      if (home) {
        home.replaceChildren(...reviews.slice(0, 3).map(createReviewCard));
        const count = document.getElementById('review-count');
        if (count) count.textContent = '· ' + reviews.length;
        const dialog = document.getElementById('full-review');
        if (dialog) dialog.onclick = event => {
          if (event.target === dialog) dialog.close();
        };
        const summary = document.querySelector('.review-summary');
        if (summary && reviews.length) {
          const n = reviews.length;
          const label = reviewLabel(n);
          const scores = reviews.map(r => Number(r.rating)).filter(v => v >= 1 && v <= 5);
          if (scores.length) {
            const average = scores.reduce((sum, v) => sum + v, 0) / scores.length;
            const stars = document.createElement('span');
            stars.textContent = '★'.repeat(Math.floor(average)) + ' ' + average.toFixed(1).replace('.', ',');
            stars.setAttribute('aria-hidden', 'true');
            summary.setAttribute('aria-label', 'Оценка на сайте ' + average.toFixed(1).replace('.', ',') + ' из 5. ' + label);
            summary.append(stars);
          }
          summary.append(label + ' ↓');
          summary.hidden = false;
          document.querySelector('.reviews-cta-btn').textContent = 'Все ' + label + ' →';
        }
        home.querySelectorAll('.review-card').forEach(compactReview);
      }
    } catch(error) {console.error("Не удалось загрузить reviews.json",error);const msg="Отзывы временно не удалось загрузить.";if(full)full.textContent=msg;if(home)home.textContent=msg;}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",loadReviews,{once:true});else loadReviews();
})();
