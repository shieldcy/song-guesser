'use strict';
/* Signing in is optional. It keeps one copy of the history online, so every browser and device
   where the player signs in shares it. Without it nothing leaves this browser. */

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const SIGNED = `${KEY}-account`; // {uid, base, out}: who signed in here, the history as it was at the last sync, and whether they signed out
const LOG_LIMIT = 5000;

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* Combines two devices. base is what both had at the last sync, so a change on either side counts,
   and so do bringing songs back and resetting. */
function merge(base, mine, theirs) {
  const newer = (b, m, t) => same(m, b) ? t : m;
  const each = (b, m, t) => Object.fromEntries([...new Set([...Object.keys(t), ...Object.keys(m)])].map(k => [k, newer(b[k], m[k], t[k])]).filter(([, v]) => v !== undefined));
  // Rounds saved before they had a time are told apart by song, result and how often that came up.
  const named = log => { const seen = {}; return log.map(x => { const k = `${x.id}|${x.r}|${x.a}|${x.t ?? ''}`; seen[k] = (seen[k] ?? 0) + 1; return [`${k}|${seen[k]}`, x]; }); };
  // A round that both had and one no longer has was reset there.
  const logs = { base: new Map(named(base.log)), mine: new Map(named(mine.log)), theirs: new Map(named(theirs.log)) };
  const log = [...new Map([...logs.theirs, ...logs.mine])].filter(([k]) => !logs.base.has(k) || (logs.mine.has(k) && logs.theirs.has(k))).map(([, x]) => x);
  return {
    ...mine,
    played: each(base.played, mine.played, theirs.played),
    rounds: each(base.rounds, mine.rounds, theirs.rounds),
    all: each(base.all, mine.all, theirs.all),
    log: log.sort((a, b) => (a.t ?? 0) - (b.t ?? 0)).slice(-LOG_LIMIT),
    mix: newer(base.mix, mine.mix, theirs.mix),
    sound: newer(base.sound, mine.sound, theirs.sound),
    facts: newer(base.facts, mine.facts, theirs.facts),
    bonus: { right: theirs.bonus.right + mine.bonus.right - base.bonus.right, total: theirs.bonus.total + mine.bonus.total - base.bonus.total },
    band: mine.band ?? theirs.band,
    seenHelp: mine.seenHelp || theirs.seenHelp,
  };
}

const account = {
  user: null, api: null, loading: null, status: '', timer: 0, running: null, again: false,

  saved() { try { return JSON.parse(localStorage.getItem(SIGNED)); } catch { return null; } },
  remember(value) { try { value ? localStorage.setItem(SIGNED, JSON.stringify(value)) : localStorage.removeItem(SIGNED); } catch { /* storage is blocked */ } },

  load() {
    return this.loading ??= Promise.all(['app', 'auth', 'firestore-lite'].map(name => import(`${SDK}firebase-${name}.js`))).then(([app, auth, store]) => {
      const project = app.initializeApp(FIREBASE);
      this.api = { ...auth, ...store, me: auth.getAuth(project), db: store.getFirestore(project) };
      if (FIREBASE.emulators) {
        auth.connectAuthEmulator(this.api.me, FIREBASE.emulators.auth, { disableWarnings: true });
        store.connectFirestoreEmulator(this.api.db, '127.0.0.1', FIREBASE.emulators.firestore);
      }
      auth.onAuthStateChanged(this.api.me, user => {
        this.user = user;
        this.draw();
        if (user) this.sync();
      });
    }).catch(error => { this.loading = null; throw error; });
  },

  // Waits a moment, so a few quick changes become one upload.
  later() { if (this.user) { clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), 2500); } },

  sync() {
    if (this.running) { this.again = true; return this.running; }
    clearTimeout(this.timer);
    return this.running = this.exchange().catch(error => { this.status = navigator.onLine ? "Couldn't save your progress. It will try again." : "You're offline. Your progress will be saved when you're back."; console.warn(error); })
      .then(() => { this.running = null; this.draw(); if (this.again) { this.again = false; this.later(); } });
  },
  async exchange() {
    const { user, api } = this;
    if (!user) return;
    this.status = 'Saving…';
    this.draw();
    const last = this.saved(), base = clean(last?.uid === user.uid ? last.base : {});
    const sent = structuredClone(state), place = api.doc(api.db, 'players', user.uid);
    const both = await api.runTransaction(api.db, async t => {
      const found = await t.get(place), theirs = clean(found.exists() ? JSON.parse(found.data().data) : {});
      const result = merge(base, sent, theirs);
      if (!found.exists() || !same(result, { ...theirs, band: result.band })) t.set(place, { data: JSON.stringify(result), updated: api.serverTimestamp() });
      return result;
    });
    if (this.user !== user) return;
    // Anything played while this was on its way stays.
    const now = merge(clean(structuredClone(sent)), state, both);
    this.remember({ uid: user.uid, base: both });
    this.status = 'Progress saved';
    if (!same(now, state)) { adopt(now); save(); }
  },

  async signIn() {
    if (location.protocol === 'file:') { this.status = 'Logging in only works on the website.'; return this.draw(); }
    this.status = '';
    try {
      await this.api.signInWithPopup(this.api.me, new this.api.GoogleAuthProvider());
    } catch (error) {
      if (!/popup-closed|cancelled-popup/.test(error.code)) this.status = error.code === 'auth/popup-blocked' ? 'Your browser blocked the login window. Allow pop-ups and try again.' : "Login failed. Please try again.";
      this.draw();
    }
  },
  async signOut() {
    await this.sync();
    await this.api.signOut(this.api.me);
    this.remember({ ...this.saved(), out: true });
    this.status = '';
    this.draw();
  },
  async erase() {
    if (!await ask('Delete your account?', 'Your saved progress is deleted. What you played in this browser stays here.', 'Delete')) return;
    const { user, api } = this;
    clearTimeout(this.timer);
    try {
      await this.running;
      await api.deleteDoc(api.doc(api.db, 'players', user.uid));
      this.user = null;
      this.remember(null);
      await user.delete().catch(() => api.signOut(api.me)); // an old sign-in can't delete itself, but its data is already gone
      this.status = 'Your account is deleted.';
    } catch { this.user = user; this.status = "Couldn't delete your account. Please try again."; }
    this.draw();
  },

  draw() {
    const { user } = this;
    $('openAccount').classList.toggle('in', !!user);
    $('accountTitle').textContent = user ? 'Your account' : 'Log in';
    $('accountText').textContent = user ? user.email : 'Save your progress and play on any device.';
    $('accountStatus').textContent = this.status;
    $('signIn').hidden = !!user;
    $('signIn').disabled = !this.api;
    $('signedIn').hidden = !user;
  },
};

if (FIREBASE) {
  $('openAccount').hidden = false;
  $('privacy').textContent = 'No tracking: your history stays in this browser unless you log in.';
  $('openAccount').onclick = () => {
    account.draw();
    $('account').showModal();
    account.load().then(() => account.draw(), () => { account.status = "Couldn't connect. Check your internet connection."; account.draw(); });
  };
  $('signIn').onclick = () => account.signIn();
  $('signOut').onclick = () => account.signOut();
  $('erase').onclick = () => account.erase();
  document.addEventListener('saved', () => account.later());
  document.addEventListener('visibilitychange', () => { if (account.user) document.hidden ? account.timer && account.sync() : account.sync(); });
  addEventListener('online', () => account.user && account.sync());
  if (account.saved() && !account.saved().out) account.load().catch(() => {});
}
