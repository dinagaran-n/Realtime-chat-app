import React from 'react';

export default function UserList({ users, currentUser, onRemoveUser, isAdmin }) {
  const userList = Object.entries(users || {}).map(([uid, u]) => ({ ...u, uid }));
  const activeCount = userList.filter(u => u.online).length;

  return (
    <div className="user-list-container">
      <div className="user-list-header">
        <h2>Active Users</h2>
        <span className="user-count">{activeCount} Online</span>
      </div>
      <div className="user-list">
        {userList.map(user => {
          const isCurrentUser = currentUser?.uid === user.uid;
          const userIsAdmin = user.email === 'dina71861@gmail.com';
          
          return (
            <div key={user.uid} className={`user-card ${isCurrentUser ? 'current' : ''}`}>
              <div className="user-card-info">
                <div className="relative-avatar">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.name} className="user-avatar" />
                  ) : (
                    <div className="user-avatar placeholder">{user.name?.[0]?.toUpperCase()}</div>
                  )}
                  <div className={`status-dot-absolute ${user.online ? 'online' : 'offline'}`} />
                </div>
                
                <span className="user-card-name">
                  {user.name}
                  {isCurrentUser && <span className="you-badge">(You)</span>}
                  {userIsAdmin && <span className="admin-badge">Admin</span>}
                </span>
              </div>
              
              {isAdmin && !userIsAdmin && (
                <button 
                  className="btn-remove" 
                  onClick={() => onRemoveUser(user.uid, user.name)}
                  title="Remove user"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
