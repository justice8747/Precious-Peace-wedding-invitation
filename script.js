  // ---- Envelope opening: flap lifts, letter rises, seal breaks, then the page reveals ----
  const cover = document.getElementById('cover');
  const envelope = document.getElementById('envelope');
  let opened = false;
  function openInvite() {
    if (opened) return;
    opened = true;
    envelope.classList.add('open');
    playMusic();
    setTimeout(() => document.body.classList.add('revealed'), 1100);
    setTimeout(() => cover.classList.add('gone'), 1500);
    setTimeout(() => { cover.style.display = 'none'; }, 2700);
  }
  envelope.addEventListener('click', openInvite);
  envelope.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openInvite(); }
  });

  // ---- Music ----
  const song = document.getElementById('song');
  const musicBtn = document.getElementById('music');
  let musicOn = false;
  function setMusic(on) {
    musicOn = on;
    musicBtn.textContent = on ? 'Pause music' : 'Play music';
    musicBtn.setAttribute('aria-pressed', String(on));
  }
  async function playMusic() {
    try {
      await song.play();
      setMusic(true);
    } catch (err) {
      setMusic(false);
      musicBtn.textContent = 'Tap to play music';
    }
  }
  musicBtn.addEventListener('click', () => {
    if (musicOn) {
      song.pause();
      setMusic(false);
    } else {
      playMusic();
    }
  });
  song.addEventListener('error', () => {
    setMusic(false);
    musicBtn.textContent = 'Music unavailable';
    musicBtn.disabled = true;
  });

  // ---- Scroll reveals ----
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.rv, .gallery button').forEach((el) => io.observe(el));

  // ---- Countdown (Nigeria is UTC+1, no daylight saving) ----
  const target = new Date('2027-01-02T10:00:00+01:00').getTime();
  const els = {
    d: document.getElementById('d'), h: document.getElementById('h'),
    m: document.getElementById('m'), s: document.getElementById('s')
  };
  const countEl = document.getElementById('count');
  function setDigit(el, value) {
    if (el.textContent === value) return;
    el.textContent = value;
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
  }
  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      countEl.outerHTML = '<p class="count-done">The day has arrived.</p>';
      clearInterval(timer);
      return;
    }
    const sec = Math.floor(diff / 1000);
    setDigit(els.d, String(Math.floor(sec / 86400)));
    setDigit(els.h, String(Math.floor((sec % 86400) / 3600)).padStart(2, '0'));
    setDigit(els.m, String(Math.floor((sec % 3600) / 60)).padStart(2, '0'));
    setDigit(els.s, String(sec % 60).padStart(2, '0'));
  }
  tick();
  const timer = setInterval(tick, 1000);


  // ---- Travel tabs ----
  document.querySelectorAll('.travel-tabs button').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.travel-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      const id = 'route-' + btn.dataset.route;
      document.querySelectorAll('.route').forEach((p) => p.classList.toggle('show', p.id === id));
    });
  });

  // ---- Gallery lightbox ----
  const lightbox = document.getElementById('lightbox');
  const lbImg = lightbox.querySelector('img');
  document.querySelectorAll('.gallery button').forEach((btn) => {
    btn.addEventListener('click', () => { lbImg.src = btn.dataset.src; lightbox.showModal(); });
  });
  lightbox.addEventListener('click', () => lightbox.close());

  // ---- RSVP: sends each response to a Google Sheet ----
  const RSVP_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwuUM6QAr4OvksM1udJ7r7zfVuySVO5d4-ooMJrKk5g3pcM4zqMvfxB_aPSH3UPzB2KFQ/exec';

  const form = document.getElementById('rsvp-form');
  const status = document.getElementById('status');
  const submitBtn = form.querySelector('.submit');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = (data.get('name') || '').toString().trim();
    const attending = data.get('attending');
    const email = (data.get('email') || '').toString().trim();
    status.classList.remove('error');

    if (!name) {
      status.textContent = 'Please enter your name so we know who to expect.';
      status.classList.add('error'); form.elements.name.focus(); return;
    }
    if (!attending) {
      status.textContent = 'Please choose whether you can join us.';
      status.classList.add('error'); return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      status.textContent = 'That email address does not look right.';
      status.classList.add('error'); form.elements.email.focus(); return;
    }

    submitBtn.disabled = true;
    status.textContent = 'Sending your response...';
    try {
      const payload = new URLSearchParams({
        name,
        attending,
        email,
        guests: data.get('guests')?.toString() || '1',
        message: data.get('message')?.toString().trim() || '',
        timestamp: new Date().toISOString()
      });
      await fetch(RSVP_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        body: payload
      });
      status.textContent = attending === 'yes'
        ? `Thank you, ${name}. We cannot wait to celebrate with you.`
        : `Thank you, ${name}. We will miss you, and we are grateful you let us know.`;
      form.reset();
    } catch (err) {
      status.textContent = 'Sorry, your response did not send. Please check your connection and try again.';
      status.classList.add('error');
    } finally {
      submitBtn.disabled = false;
    }
  });