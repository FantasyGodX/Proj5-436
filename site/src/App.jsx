import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { listMyQuests, listQuests } from './api.js';
import AuthForm from './AuthForm.jsx';
import QuestForm from './QuestForm.jsx';
import QuestCard from './QuestCard.jsx';

export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false); // false until the saved session is checked
  const [view, setView] = useState('all'); // 'all' (public) or 'mine' (login only)
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Restore the saved session on load (so a refresh keeps you logged in)
  // and stay in sync when the user logs in or out.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;
  // Visitors cannot be on the login-only view.
  const activeView = user ? view : 'all';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setQuests(activeView === 'mine' ? await listMyQuests() : await listQuests());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeView]);

  useEffect(() => {
    if (ready) load();
  }, [ready, load, user?.id]);

  const replace = (q) => setQuests((list) => list.map((x) => (x.id === q.id ? q : x)));
  const remove = (id) => setQuests((list) => list.filter((x) => x.id !== id));

  if (!ready) return <p className="muted center">Loading...</p>;

  return (
    <main>
      <header className="row">
        <h1>Quest Board</h1>
        {user && (
          <div className="row">
            <span className="muted">Logged in as {user.email}</span>
            <button onClick={() => supabase.auth.signOut()}>Log out</button>
          </div>
        )}
      </header>

      {user ? (
        <>
          <QuestForm onCreated={(q) => setQuests((list) => [q, ...list])} />
          <nav className="row tabs">
            <button className={activeView === 'all' ? 'active' : ''} onClick={() => setView('all')}>
              All quests
            </button>
            <button className={activeView === 'mine' ? 'active' : ''} onClick={() => setView('mine')}>
              My quests
            </button>
          </nav>
        </>
      ) : (
        <>
          <p className="muted">Anyone can browse the board. Log in to post and manage your own quests.</p>
          <AuthForm />
        </>
      )}

      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="muted">Loading quests...</p>
      ) : quests.length === 0 ? (
        <p className="muted">No quests yet.</p>
      ) : (
        <ul className="list">
          {quests.map((q) => (
            <QuestCard
              key={q.id}
              quest={q}
              isOwner={user?.id === q.user_id}
              onChanged={replace}
              onDeleted={remove}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
