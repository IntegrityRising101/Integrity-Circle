import { useEffect, useState } from 'react';
import { auth, db } from './firebase';
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, updateProfile
} from 'firebase/auth';
import {
  collection, addDoc, setDoc, getDoc, doc, query, where, orderBy, limit,
  onSnapshot, serverTimestamp, deleteDoc
} from 'firebase/firestore';

const PROMPTS = ["Today's win", "What I'm working on", "Something I'm grateful for", "A way I showed up for myself"];
const REACTIONS = [['inspired', '✨ Inspired'], ['proud', '👏 Proud of you'], ['keep_going', '💪 Keep going']];
const LIMIT_SECS = 60 * 60; // change 60 to set minutes per day

function useDailyTimer(uid) {
  const [secs, setSecs] = useState(null);
  useEffect(() => {
    let alive = true;
    let timer;
    const today = () => new Date().toLocaleDateString('en-CA');
    let day = today();
    let total = 0;
    let saved = 0;
    const save = () => {
      if (total === saved) return;
      saved = total;
      setDoc(doc(db, 'users', uid, 'usage', day), { secs: total }).catch(() => {});
    };
    getDoc(doc(db, 'users', uid, 'usage', day))
      .then(s => (s.exists() ? s.data().secs : 0))
      .catch(() => 0)
      .then(start => {
        if (!alive) return;
        total = saved = start;
        setSecs(total);
        timer = setInterval(() => {
          if (document.visibilityState !== 'visible') return;
          if (today() !== day) { save(); day = today(); total = 0; saved = 0; }
          if (total >= LIMIT_SECS) return;
          total += 5;
          setSecs(total);
          if (total % 120 === 0 || total >= LIMIT_SECS) save();
        }, 5000);
      });
    const onHide = () => { if (document.visibilityState === 'hidden') save(); };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      save();
    };
  }, [uid]);
  return secs;
}

function TimesUp() {
  return (
    <div className="center">
      <h1>That's your hour 🌱</h1>
      <p>You've had your time in Integrity Circle today. Go enjoy the good stuff: take a walk, drink some water, call someone you love. Come back tomorrow.</p>
      <button onClick={() => signOut(auth)}>Log out</button>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  if (user === undefined) return <p className="center">Loading…</p>;
  return <div className="wrap">{user ? <Feed user={user} /> : <Login />}</div>;
}

function Login() {
  const [mode, setMode] = useState('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setErr('');
    try {
      if (mode === 'up') {
        const n = name.trim().slice(0, 40);
        if (!n) return setErr('Please add a display name.');
        if (!agree) return setErr('Please agree to the community rules.');
        const c = await createUserWithEmailAndPassword(auth, email, pw);
        await updateProfile(c.user, { displayName: n });
        await setDoc(doc(db, 'users', c.user.uid), { displayName: n, createdAt: serverTimestamp() });
      } else {
        await signInWithEmailAndPassword(auth, email, pw);
      }
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>Integrity Circle</h1>
      <p>A positive place to share wins and lift each other up.</p>
      {mode === 'up' && <input placeholder="Display name" value={name} onChange={e => setName(e.target.value)} />}
      <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" placeholder="Password (6+ characters)" value={pw} onChange={e => setPw(e.target.value)} />
      {mode === 'up' && (
        <label>
          <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} style={{ width: 'auto' }} />{' '}
                    I am 18 or older, and I agree to the{' '}
          <a href="https://github.com/IntegrityRising101/Integrity-Circle/blob/main/TERMS.md" target="_blank" rel="noreferrer">Terms</a>,{' '}
          <a href="https://github.com/IntegrityRising101/Integrity-Circle/blob/main/PRIVACY.md" target="_blank" rel="noreferrer">Privacy Policy</a>, and{' '}
          <a href="https://github.com/IntegrityRising101/Integrity-Circle/blob/main/COMMUNITY_RULES.md" target="_blank" rel="noreferrer">Community Rules</a>.
          I promise to be kind and encouraging.
        </label>
      )}
      {err && <p className="err">{err}</p>}
      <div className="row">
        <button className="main" type="submit">{mode === 'up' ? 'Join' : 'Log in'}</button>
        <button type="button" onClick={() => setMode(mode === 'up' ? 'in' : 'up')}>
          {mode === 'up' ? 'I have an account' : 'Create account'}
        </button>
      </div>
    </form>
  );
}

function Feed({ user }) {
  const secs = useDailyTimer(user.uid);
  const [posts, setPosts] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => onSnapshot(
    query(collection(db, 'posts'), where('isHidden', '==', false), orderBy('createdAt', 'desc'), limit(50)),
    s => setPosts(s.docs.map(d => ({ id: d.id, ...d.data() }))),
    () => setErr('Feed is still getting ready. Try again in a few minutes.')
  ), []);

  useEffect(() => onSnapshot(
    collection(db, 'users', user.uid, 'blocks'),
    s => setBlocked(s.docs.map(d => d.id))
  ), [user.uid]);

  async function post(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    await addDoc(collection(db, 'posts'), {
      userId: user.uid,
      authorName: user.displayName || 'Friend',
      prompt,
      body: body.slice(0, 1000),
      isHidden: false,
      createdAt: serverTimestamp()
    });
    setText('');
  }

  if (secs === null) return <p className="center">Loading…</p>;
  if (secs >= LIMIT_SECS) return <TimesUp />;

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Integrity Circle</h1>
        <button onClick={() => signOut(auth)}>Log out</button>
      </div>
      <p>{Math.max(0, Math.round((LIMIT_SECS - secs) / 60))} min left today</p>
      <form className="card" onSubmit={post}>
        <select value={prompt} onChange={e => setPrompt(e.target.value)}>
          {PROMPTS.map(p => <option key={p}>{p}</option>)}
        </select>
        <textarea rows="3" maxLength="1000" placeholder="Share something positive…" value={text} onChange={e => setText(e.target.value)} />
        <button className="main" type="submit">Share</button>
      </form>
      {err && <p className="err">{err}</p>}
      {posts.filter(p => !blocked.includes(p.userId)).map(p => (
        <PostCard key={p.id} post={p} user={user} />
      ))}
    </>
  );
}

function PostCard({ post, user }) {
  const [reacts, setReacts] = useState([]);

  useEffect(() => onSnapshot(
    collection(db, 'posts', post.id, 'reactions'),
    s => setReacts(s.docs.map(d => ({ uid: d.id, kind: d.data().kind })))
  ), [post.id]);

  const mine = reacts.find(r => r.uid === user.uid)?.kind;

  async function react(kind) {
    const ref = doc(db, 'posts', post.id, 'reactions', user.uid);
    if (mine === kind) await deleteDoc(ref);
    else await setDoc(ref, { kind });
  }
  async function report() {
    await addDoc(collection(db, 'reports'), { reporterId: user.uid, postId: post.id, createdAt: serverTimestamp() });
    alert('Thank you. We will review this post.');
  }
  async function block() {
    if (confirm('Block this person? You will no longer see their posts.')) {
      await setDoc(doc(db, 'users', user.uid, 'blocks', post.userId), { at: serverTimestamp() });
    }
  }

  return (
    <article className="card">
      <div className="meta">
        <span className="avatar">{(post.authorName || '?')[0].toUpperCase()}</span>
        <b>{post.authorName}</b>
      </div>
      {post.prompt && <div className="prompt">{post.prompt}</div>}
      <p>{post.body}</p>
      <div className="row">
        {REACTIONS.map(([k, label]) => (
          <button key={k} className={mine === k ? 'on' : ''} onClick={() => react(k)}>
            {label} {reacts.filter(r => r.kind === k).length || ''}
          </button>
        ))}
      </div>
      <div className="row small">
        {post.userId === user.uid
          ? <button onClick={() => deleteDoc(doc(db, 'posts', post.id))}>Delete</button>
          : <><button onClick={report}>Report</button><button onClick={block}>Block</button></>}
      </div>
    </article>
  );
}
