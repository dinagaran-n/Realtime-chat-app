import React, { useState, useEffect, useRef } from 'react';

const formatTime = (ts) => {
  if (!ts) return '';
  const date = new Date(ts);
  const now = new Date();
  
  const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isToday = date.toDateString() === now.toDateString();
  
  if (isToday) return `${timeString} • Today`;
  return `${timeString} • ${date.toLocaleDateString()}`;
};

export default function ActivityFeed({ activities, currentUser, isAdmin, onSendMessage, onDeleteMessage, onClearChat, loading }) {
  const [message, setMessage] = useState('');
  const feedEndRef = useRef(null);

  const actList = Object.entries(activities || {}).map(([id, a]) => ({ id, ...a }));
  actList.sort((a, b) => a.timestamp - b.timestamp);

  useEffect(() => {
    if (feedEndRef.current) {
      feedEndRef.current.scrollIntoView({ behavior: 'auto' });
    }
  }, [activities]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim() || loading) return;
    onSendMessage(message.trim());
    setMessage('');
  };

  const handleClear = () => {
    if (window.confirm("Are you sure you want to clear all messages? This action cannot be undone.")) {
       onClearChat();
    }
  }

  return (
    <div className="feed-container">
      <div className="feed-header">
        <h2>Activity Chat</h2>
        {isAdmin && (
          <button className="btn-ghost btn-danger" onClick={handleClear}>
            Clear All Messages
          </button>
        )}
      </div>
      
      <div className="feed-list flex-col list-container">
        {actList.length === 0 ? (
          <div className="empty-state">No messages yet. Start the conversation!</div>
        ) : (
          actList.map(act => {
            const isSystem = act.type === 'system';
            const isMe = currentUser && act.uid === currentUser.uid;
            
            if (isSystem) {
              return (
                <div key={act.id} className="system-msg center-msg">
                  <span className="msg-text">{act.username} {act.message}</span>
                </div>
              );
            }
            
            return (
              <div key={act.id} className={`chat-wrapper ${isMe ? 'chat-right' : 'chat-left'}`}>
                {!isMe && (
                  <div className="chat-avatar">
                     {act.photoURL ? <img src={act.photoURL} alt={act.username}/> : <span>{act.username?.[0]?.toUpperCase()}</span>}
                  </div>
                )}
                
                <div className="chat-body-container">
                   {!isMe && <div className="chat-name">{act.username}</div>}
                   
                   <div className="chat-bubble-row">
                     {isAdmin && !isSystem && (
                       <button className="btn-delete-msg" onClick={() => {
                          if (window.confirm("Delete this message?")) onDeleteMessage(act.id);
                       }} title="Delete message">
                         <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                       </button>
                     )}
                     <div className="chat-bubble">
                        {act.message}
                     </div>
                   </div>
                   
                   <div className="chat-time">{formatTime(act.timestamp)}</div>
                </div>
              </div>
            );
          })
        )}
        <div ref={feedEndRef} />
      </div>

      <form className="feed-input-area" onSubmit={handleSend}>
        <input 
          type="text" 
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Message..."
          className="msg-input"
          disabled={loading}
        />
        <button type="submit" className="btn-primary" disabled={!message.trim() || loading}>
          {loading ? 'Sending' : 'Send'}
        </button>
      </form>
    </div>
  );
}
