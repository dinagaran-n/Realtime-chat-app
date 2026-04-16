import { useState, useEffect, useRef } from 'react';
import { ref, onValue, set, get, push, remove, serverTimestamp, onDisconnect } from 'firebase/database';
import { signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';
import { db, auth, googleProvider } from './firebase';

import LoginScreen from './components/LoginScreen';
import ActivityFeed from './components/ActivityFeed';
import UserList from './components/UserList';

const ADMIN_EMAIL = 'dina71861@gmail.com';

export default function App() {
  const [users, setUsers] = useState({});
  const [activities, setActivities] = useState({});
  
  const [currentUser, setCurrentUser] = useState(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // 1. Separate auth state and DB state tracking
  const [authReady, setAuthReady] = useState(false);
  const [dbUserReady, setDbUserReady] = useState(false);
  
  const authReadyRef = useRef(false);
  const dbUserReadyRef = useRef(false);
  const isInitialTrigger = useRef(true);
  
  const [loginError, setLoginError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msgLoading, setMsgLoading] = useState(false);

  const disconnectRef = useRef(null);
  const activeDisconnectRef = useRef(null);
  const sessionValid = useRef(true);

  // Sync state variables to refs to ensure safe closures in our listener
  useEffect(() => { authReadyRef.current = authReady; }, [authReady]);
  useEffect(() => { dbUserReadyRef.current = dbUserReady; }, [dbUserReady]);

  // Global subscriptions
  useEffect(() => {
    const usersRef = ref(db, 'users');
    const unsubUsers = onValue(usersRef, snap => setUsers(snap.val() || {}));

    const actRef = ref(db, 'activities');
    const unsubAct = onValue(actRef, snap => setActivities(snap.val() || {}));

    return () => { unsubUsers(); unsubAct(); };
  }, []);

  // 2. Control Login Flow: Auth State Monitoring
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthInitialized(true);
      
      if (user) {
        if (!sessionValid.current) return; 
        
        const userData = {
          uid: user.uid,
          name: user.displayName || 'Google User',
          email: user.email,
          photoURL: user.photoURL,
        };
        
        setCurrentUser(userData);
        setIsAdmin(user.email === ADMIN_EMAIL);
        setAuthReady(true); // First set authReady = true
      } else {
        setCurrentUser(null);
        setIsAdmin(false);
        setAuthReady(false);
        setDbUserReady(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // 3. Control Login Flow: DB Write operation
  useEffect(() => {
    if (!currentUser || !authReady) return;
    
    let timeoutId = null;
    const myUserRef = ref(db, `users/${currentUser.uid}`);
    
    const initPresence = async () => {
      try {
        // Then write user data to /users/{uid}
        await set(myUserRef, {
          name: currentUser.name,
          email: currentUser.email,
          photoURL: currentUser.photoURL,
          online: true
        });
        
        // Setup disconnects
        const discRef = onDisconnect(myUserRef);
        disconnectRef.current = discRef;
        await discRef.update({ online: false });

        const actLeaveRef = push(ref(db, 'activities'));
        const actDisc = onDisconnect(actLeaveRef);
        activeDisconnectRef.current = actDisc;
        actDisc.set({
          uid: currentUser.uid,
          username: currentUser.name,
          type: 'system',
          message: 'left the chat',
          timestamp: serverTimestamp()
        });

        //ONLY AFTER successful write + minimal delay -> set dbUserReady = true
        timeoutId = setTimeout(() => {
          setDbUserReady(true);
        }, 500);

      } catch (err) {
        console.error("Presence execution failed:", err);
      }
    };

    initPresence();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [currentUser?.uid, authReady]);


  // 4. Fix Realtime Listener: Dedicated listener exclusively for catching Admin removal
  useEffect(() => {
    if (!currentUser) return;
    
    isInitialTrigger.current = true;
    const myUserRef = ref(db, `users/${currentUser.uid}`);
    
    const unsubMe = onValue(myUserRef, (snap) => {
      // Ignore the first listener trigger (initial load)
      if (isInitialTrigger.current) {
        isInitialTrigger.current = false;
        return;
      }
      
      // Strict conditions check
      if (!authReadyRef.current) return;
      if (!dbUserReadyRef.current) return;
      
      // Only logout if authReady, dbUserReady are TRUE, and snapshot does NOT exist
      if (!snap.exists()) {
        sessionValid.current = false; // block immediate auto-relog loops
        alert("You have been removed by admin");
        handleLogout(true);
      }
    });

    return () => unsubMe();
  }, [currentUser?.uid]); // Attach once based on UID


  const handleGoogleLogin = async () => {
    setLoading(true);
    setLoginError(null);
    sessionValid.current = true; // Reset valid state allowing strict re-logins
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      const snap = await get(ref(db, `users/${user.uid}`));
      if (!snap.exists()) {
        await push(ref(db, 'activities'), {
          uid: user.uid,
          username: user.displayName || 'A user',
          type: 'system',
          message: 'joined the chat',
          timestamp: serverTimestamp()
        });
      }
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async (forced = false) => {
    if (currentUser && !forced) {
       await set(ref(db, `users/${currentUser.uid}/online`), false);
       await push(ref(db, 'activities'), {
          uid: currentUser.uid,
          username: currentUser.name,
          type: 'system',
          message: 'left the chat',
          timestamp: serverTimestamp()
       });
    }
    
    if (disconnectRef.current) disconnectRef.current.cancel();
    if (activeDisconnectRef.current) activeDisconnectRef.current.cancel();
    
    await signOut(auth);
    setAuthReady(false);
    setDbUserReady(false);
    setCurrentUser(null);
    setIsAdmin(false);
  };

  const handleSendMessage = async (msg) => {
    if (!currentUser) return;
    setMsgLoading(true);
    try {
      await push(ref(db, 'activities'), {
        uid: currentUser.uid,
        username: currentUser.name,
        email: currentUser.email,
        photoURL: currentUser.photoURL,
        type: 'user',
        message: msg,
        timestamp: serverTimestamp()
      });
    } finally {
      setMsgLoading(false);
    }
  };

  const handleDeleteMessage = async (msgId) => {
    if (!isAdmin) return;
    await remove(ref(db, `activities/${msgId}`));
  };

  const handleClearChat = async () => {
    if (!isAdmin) return;
    await remove(ref(db, 'activities'));
  };

  const handleRemoveUser = async (uid, username) => {
    if (!isAdmin || uid === currentUser.uid) return;
    
    if (window.confirm(`Are you sure you want to remove ${username}?`)) {
       await push(ref(db, 'activities'), {
          uid: uid,
          username: username,
          type: 'system',
          message: 'was removed by Admin',
          timestamp: serverTimestamp()
       });
       
       await remove(ref(db, `users/${uid}`));
    }
  };

  if (!authInitialized) {
    return <div className="login-overlay"><div className="login-header"><h1>Loading...</h1></div></div>;
  }

  if (!currentUser) {
    return (
      <LoginScreen 
        onLogin={handleGoogleLogin} 
        error={loginError} 
        loading={loading} 
      />
    );
  }

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-title">
          <h1>Activity Dashboard</h1>
          <p>Real-time chat & monitoring</p>
        </div>
        <div className="header-user">
          <span className="header-username">{currentUser.name}</span>
          <button className="btn-ghost" onClick={() => handleLogout(false)}>Logout</button>
        </div>
      </header>
      
      <main className="main-layout">
        <ActivityFeed 
          activities={activities}
          currentUser={currentUser}
          isAdmin={isAdmin}
          onSendMessage={handleSendMessage}
          onDeleteMessage={handleDeleteMessage}
          onClearChat={handleClearChat}
          loading={msgLoading} 
        />
        <UserList 
          users={users} 
          currentUser={currentUser} 
          isAdmin={isAdmin}
          onRemoveUser={handleRemoveUser} 
        />
      </main>
    </div>
  );
}
