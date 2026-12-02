import { useState } from 'react';
import BrandMark from './BrandMark.jsx';
import { Icon } from './Icons.jsx';

function formatTime(value) {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(value);
  } catch {
    return '';
  }
}

export default function MessageBubble({ message }) {
  const [copied, setCopied] = useState(false);
  const isAssistant = message.role === 'assistant';

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className={`message message--${isAssistant ? 'assistant' : 'user'}`}>
      {isAssistant && (
        <div className="message__avatar" aria-hidden="true">
          <BrandMark compact />
        </div>
      )}
      <div className="message__body">
        <div className="message__meta">
          <span>{isAssistant ? 'Virtual-Sathi' : 'You'}</span>
          <time dateTime={message.createdAt.toISOString()}>{formatTime(message.createdAt)}</time>
        </div>
        <div className="message__bubble">
          {message.kind === 'voice' && (
            <span className={`message__kind${message.voiceStatus === 'processing' ? ' message__kind--pending' : ''}`}>
              {message.voiceStatus === 'processing' ? 'Sending voice message' : message.voiceStatus === 'failed' ? 'Voice message failed' : 'Voice transcript'}
            </span>
          )}
          <p>{message.content}</p>
        </div>
        {isAssistant && (
          <div className="message__tools">
            <button type="button" className="text-action" onClick={copyMessage} aria-label={copied ? "Reply copied" : "Copy Virtual-Sathi's reply"}>
              <Icon name={copied ? 'check' : 'copy'} size={14} />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
