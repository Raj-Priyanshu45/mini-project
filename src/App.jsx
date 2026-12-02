import { useEffect, useRef, useState } from 'react';
import BrandMark from './components/BrandMark.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import {
  endKeycloakSession,
  getKeycloakUser,
  initializeKeycloak,
  keycloak,
  keycloakConfigurationHint,
  refreshKeycloakToken,
  startKeycloakLogin,
  startKeycloakRegistration,
} from './services/keycloak.js';
import Composer from './components/Composer.jsx';
import { Icon } from './components/Icons.jsx';
import MessageBubble from './components/MessageBubble.jsx';
import WelcomePanel from './components/WelcomePanel.jsx';
import { sendChatMessage, sendVoiceMessage } from './services/chatApi.js';

function createId() {
  return globalThis.crypto?.randomUUID?.() || `message-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function TypingIndicator() {
  return (
    <div className="typing-row" role="status" aria-label="Virtual-Sathi is thinking">
      <div className="typing-row__avatar"><BrandMark compact /></div>
      <div className="typing-card">
        <span>Taking a moment with your words</span>
        <span className="typing-dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}

function ErrorNotice({ message, onRetry, onDismiss, canRetry }) {
  if (!message) return null;
  return (
    <div className="error-notice" role="alert">
      <span className="error-notice__mark" aria-hidden="true">!</span>
      <p>{message}</p>
      <div className="error-notice__actions">
        {canRetry && <button type="button" className="text-action text-action--dark" onClick={onRetry}><Icon name="refresh" size={14} /> Try again</button>}
        <button type="button" className="icon-button icon-button--small" onClick={onDismiss} aria-label="Dismiss error"><Icon name="close" size={15} /></button>
      </div>
    </div>
  );
}

function ChatExperience({ user, onLogout }) {
  const [messages, setMessages] = useState([]);
  const [composerText, setComposerText] = useState('');
  const [selectedFeeling, setSelectedFeeling] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [apiStatus, setApiStatus] = useState('idle');
  const [error, setError] = useState('');
  const [failedRequest, setFailedRequest] = useState(null);
  const bottomRef = useRef(null);
  const controllerRef = useRef(null);

  useEffect(() => {
    const bottom = bottomRef.current;
    if (!bottom) return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    bottom.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'end' });
  }, [messages, isSending, error]);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const resetConversation = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setMessages([]);
    setComposerText('');
    setSelectedFeeling('');
    setIsSending(false);
    setError('');
    setFailedRequest(null);
    setApiStatus('idle');
  };

  const chooseFeeling = (feeling) => {
    setSelectedFeeling(feeling.id);
    setComposerText(feeling.prompt);
  };

  const submitMessage = async (providedText = composerText, options = {}) => {
    const text = String(providedText || '').trim();
    if (!text || isSending) return;

    const messageId = options.messageId || createId();
    if (!options.isRetry) {
      setMessages((current) => [...current, {
        id: messageId,
        role: 'user',
        content: text,
        createdAt: new Date(),
      }]);
      setComposerText('');
      setSelectedFeeling('');
    }

    setError('');
    setFailedRequest(null);
    setIsSending(true);
    setApiStatus('connecting');

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const reply = await sendChatMessage(text, { signal: controller.signal });
      setMessages((current) => [...current, {
        id: createId(),
        role: 'assistant',
        content: reply,
        createdAt: new Date(),
      }]);
      setApiStatus('connected');
    } catch (requestError) {
      if (requestError?.name !== 'AbortError') {
        setApiStatus('offline');
        setError(requestError?.message || 'Something interrupted the connection. Please try again.');
        setFailedRequest({ type: 'text', text, messageId });
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setIsSending(false);
      }
    }
  };

  const submitVoice = async (file, options = {}) => {
    if (!file || isSending) return;

    const messageId = options.messageId || createId();
    if (!options.isRetry) {
      setMessages((current) => [...current, {
        id: messageId,
        role: 'user',
        kind: 'voice',
        voiceStatus: 'processing',
        content: file.name,
        createdAt: new Date(),
      }]);
    } else {
      setMessages((current) => current.map((message) => (
        message.id === messageId ? { ...message, voiceStatus: 'processing' } : message
      )));
    }

    setError('');
    setFailedRequest(null);
    setIsSending(true);
    setApiStatus('connecting');

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const result = await sendVoiceMessage(file, { signal: controller.signal });
      setMessages((current) => current.map((message) => (
        message.id === messageId
          ? { ...message, content: result.transcript, voiceStatus: 'sent', emotion: result.emotion }
          : message
      )));
      setMessages((current) => [...current, {
        id: createId(),
        role: 'assistant',
        content: result.reply,
        createdAt: new Date(),
      }]);
      setApiStatus('connected');
    } catch (requestError) {
      if (requestError?.name !== 'AbortError') {
        setMessages((current) => current.map((message) => (
          message.id === messageId ? { ...message, voiceStatus: 'failed' } : message
        )));
        setApiStatus('offline');
        setError(requestError?.message || 'Something interrupted the voice message. Please try again.');
        setFailedRequest({ type: 'voice', file, messageId });
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setIsSending(false);
      }
    }
  };

  const retryLastMessage = () => {
    if (!failedRequest || isSending) return;
    if (failedRequest.type === 'voice') {
      submitVoice(failedRequest.file, { isRetry: true, messageId: failedRequest.messageId });
      return;
    }
    submitMessage(failedRequest.text, { isRetry: true, messageId: failedRequest.messageId });
  };

  const connectionLabel = apiStatus === 'connected'
    ? 'Connected'
    : apiStatus === 'offline'
      ? 'Connection issue'
      : apiStatus === 'connecting'
        ? 'Reaching out'
        : 'Ready when you are';

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to conversation</a>

      <aside className="sidebar" aria-label="Virtual-Sathi information">
        <div className="sidebar__brand"><BrandMark /></div>

        <button type="button" className="new-chat-button" onClick={resetConversation}>
          <span className="new-chat-button__icon"><Icon name="plus" size={17} /></span>
          <span>New conversation</span>
        </button>

        <div className="sidebar__section">
          <span className="sidebar__label">A MOMENT FOR YOU</span>
          <div className="sidebar-note">
            <span className="sidebar-note__icon"><Icon name="heart" size={17} /></span>
            <p>There is no perfect way to feel. You can show up exactly as you are.</p>
            <span className="sidebar-note__signoff">A gentle reminder</span>
          </div>
        </div>

        <div className="sidebar__section sidebar__section--pace">
          <span className="sidebar__label">A LITTLE GUIDANCE</span>
          <div className="pace-item"><span className="pace-item__number">01</span><span>Take your time</span></div>
          <div className="pace-item"><span className="pace-item__number">02</span><span>There is no judgement here</span></div>
          <div className="pace-item"><span className="pace-item__number">03</span><span>One thought is enough</span></div>
        </div>

        <div className="sidebar__bottom">
          <div className="privacy-note">
            <span className="privacy-note__icon"><Icon name="leaf" size={17} /></span>
            <div>
              <strong>A space to reflect</strong>
              <p>Feel Free to open up.</p>
            </div>
          </div>
          <div className="sidebar-account">
            <div className="sidebar-account__identity">
              <span className="sidebar-account__avatar" aria-hidden="true">{(user?.username || user?.email || 'S').slice(0, 1).toUpperCase()}</span>
              <span><strong>{user?.username || 'Your space'}</strong><small>{user?.isGuest ? 'Guest access' : (user?.email || 'Signed in')}</small></span>
            </div>
            <button type="button" className="sidebar-signout" onClick={onLogout}><Icon name="logout" size={14} /> {user?.isGuest ? 'Leave free chat' : 'Sign out'}</button>
          </div>
          <div className="sidebar__version">VIRTUAL-SATHI <span>·</span> MADE FOR HUMAN MOMENTS</div>
        </div>
      </aside>

      <main className="main-panel" id="main-content">
        <h1 className="sr-only">Virtual-Sathi — a supportive AI companion</h1>
        <header className="mobile-header">
          <BrandMark />
          <button type="button" className="icon-button mobile-header__new" onClick={resetConversation} aria-label="Start a new conversation">
            <Icon name="plus" size={20} />
          </button>
        </header>

        <header className="topbar">
          <div className="topbar__left">
            <span className="topbar__eyebrow">A SPACE TO PAUSE</span>
            <span className="topbar__divider" aria-hidden="true" />
            <span className="topbar__subline">No judgement. No rush.</span>
          </div>
          <div className="topbar__right">
            <div className={`connection-pill connection-pill--${apiStatus}`} aria-live="polite">
              <span className="connection-pill__dot" />
              {connectionLabel}
            </div>
            {messages.length > 0 && (
              <button type="button" className="clear-button" onClick={resetConversation}>
                <Icon name="refresh" size={14} />
                <span>Start over</span>
              </button>
            )}
            <button type="button" className="clear-button signout-topbar" onClick={onLogout}>
              <Icon name="logout" size={14} />
              <span>{user?.isGuest ? 'Leave free chat' : 'Sign out'}</span>
            </button>
          </div>
        </header>

        <section className="conversation-layout" aria-label="Chat with Virtual-Sathi">
          <div className={`conversation-scroll ${messages.length === 0 ? 'conversation-scroll--empty' : ''}`}>
            {messages.length === 0 ? (
              <WelcomePanel
                selectedFeeling={selectedFeeling}
                onFeelingSelect={chooseFeeling}
                onPrompt={setComposerText}
              />
            ) : (
              <div className="conversation-content">
                <div className="conversation-date"><span /> TODAY, {new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date()).toUpperCase()} <span /></div>
                <div className="message-list" role="log" aria-label="Conversation messages" aria-live="polite" aria-relevant="additions">
                  {messages.map((message) => <MessageBubble key={message.id} message={message} />)}
                  {isSending && <TypingIndicator />}
                </div>
                <div ref={bottomRef} className="scroll-anchor" />
              </div>
            )}
          </div>

          <div className="composer-area">
            <ErrorNotice
              message={error}
              onRetry={retryLastMessage}
              onDismiss={() => setError('')}
              canRetry={Boolean(failedRequest)}
            />
            <Composer
              value={composerText}
              onChange={setComposerText}
              onSubmit={() => submitMessage()}
              onAudioSubmit={submitVoice}
              canRecordAudio={Boolean(keycloak.authenticated && !user?.isGuest)}
              disabled={isSending}
            />
            <p className="composer-disclaimer">
              <Icon name="leaf" size={13} />
              Virtual-Sathi is an AI companion, not a substitute for professional care. For immediate danger, contact local emergency services or someone you trust.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}


export default function App() {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState('checking');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;

    keycloak.onTokenExpired = async () => {
      try {
        await refreshKeycloakToken(30);
      } catch (error) {
        if (active) {
          setUser(null);
          setAuthError('Your sign-in session expired. Please sign in again.');
        }
      }
    };

    initializeKeycloak()
      .then((authenticated) => {
        if (!active) return;
        setUser(authenticated ? getKeycloakUser() : null);
        setAuthStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        setAuthError(error?.message || 'Could not connect to Keycloak. Check the server, realm and client settings.');
        setAuthStatus('ready');
      });

    return () => { active = false; };
  }, []);

  const handleLogout = async () => {
    if (user?.isGuest) {
      setUser(null);
      setAuthStatus('ready');
      return;
    }
    try {
      await endKeycloakSession();
    } catch (error) {
      setUser(null);
      setAuthStatus('ready');
    }
  };

  const handleKeycloakLogin = async () => {
    setAuthError('');
    try {
      await startKeycloakLogin();
    } catch (error) {
      setAuthError(error?.message || 'Could not open the Keycloak sign-in page.');
    }
  };

  const handleKeycloakRegister = async () => {
    setAuthError('');
    try {
      await startKeycloakRegistration();
    } catch (error) {
      setAuthError(error?.message || 'Could not open the Keycloak registration page.');
    }
  };

  if (authStatus === 'checking') {
    return (
      <main className="auth-loading" aria-live="polite">
        <BrandMark />
        <span>Connecting to your secure sign-in…</span>
      </main>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onLogin={handleKeycloakLogin}
        onRegister={handleKeycloakRegister}
        onGuest={() => { setAuthError(''); setUser({ username: 'Guest', email: '', isGuest: true }); }}
        error={authError}
        keycloakHint={keycloakConfigurationHint()}
      />
    );
  }

  return <ChatExperience user={user} onLogout={handleLogout} />;
}
