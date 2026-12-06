import { useState } from 'react';
import { createQuest } from './api.js';

export default function QuestForm({ onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      // Note: no user_id here. The API takes the owner from the verified token.
      const quest = await createQuest({ title, description });
      setTitle('');
      setDescription('');
      onCreated(quest);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Post a quest</h2>
      <label>
        Title
        <input required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label>
        Description
        <textarea maxLength={2000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <button disabled={busy}>{busy ? 'Posting...' : 'Post quest'}</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
