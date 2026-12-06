import { useState } from 'react';
import { deleteQuest, updateQuest } from './api.js';

const NEXT = { open: 'claimed', claimed: 'done', done: 'open' };

// The buttons only show for the owner, but that is just UI.
// The API and Row Level Security refuse anyone else.
export default function QuestCard({ quest, isOwner, onChanged, onDeleted }) {
  const [error, setError] = useState('');

  async function advance() {
    setError('');
    try {
      onChanged(await updateQuest(quest.id, { status: NEXT[quest.status] }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    if (!confirm('Delete this quest?')) return;
    setError('');
    try {
      await deleteQuest(quest.id);
      onDeleted(quest.id);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <li className="card quest">
      <div className="row">
        <h3>{quest.title}</h3>
        <span className={`badge ${quest.status}`}>{quest.status}</span>
      </div>
      {quest.description && <p>{quest.description}</p>}
      {isOwner && (
        <div className="row">
          <button onClick={advance}>Mark {NEXT[quest.status]}</button>
          <button className="danger" onClick={remove}>Delete</button>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </li>
  );
}
