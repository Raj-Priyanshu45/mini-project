import BrandMark from './BrandMark.jsx';
import { Icon } from './Icons.jsx';

function AuthError({ message }) {
  if (!message) return null;
  return (
    <div className="auth-alert auth-alert--error" role="alert">
      <span aria-hidden="true">!</span>
      <p>{message}</p>
    </div>
  );
}

export default function AuthScreen({ onLogin, onRegister, onGuest, error, keycloakHint }) {
  return (
    <main className="auth-page">
      <div className="auth-backdrop auth-backdrop--one" aria-hidden="true" />
      <div className="auth-backdrop auth-backdrop--two" aria-hidden="true" />
      <section className="auth-layout" aria-label="Virtual-Sathi account access">
        <div className="auth-story">
          <BrandMark />
          <div className="auth-story__copy">
            <span className="auth-kicker"><span /> A GENTLER PLACE TO LAND</span>
            <h1>You don't have to<br /><em>figure it all out</em><br />right now.</h1>
            <p>Some days are heavy. Some thoughts are hard to say out loud. Virtual-Sathi is here to help you pause, reflect, and take the next small step.</p>
          </div>
          <div className="auth-story__foot"><Icon name="heart" size={16} /> Made for real feelings, one conversation at a time.</div>
        </div>

        <div className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-card__topline">
              <span className="auth-card__topmark"><BrandMark compact /></span>
              <span className="auth-card__topnote">YOUR SPACE, YOUR PACE</span>
            </div>

            <div className="auth-heading">
              <span className="section-kicker">WELCOME TO VIRTUAL-SATHI</span>
              <h2>A little space for you.</h2>
              <p>Sign in securely to continue to your personal space, or create an account in a few moments.</p>
            </div>

            <AuthError message={error} />

            <div className="keycloak-status">
              <span className="keycloak-status__dot" aria-hidden="true" />
              <span>Secure sign-in powered by Keycloak</span>
            </div>

            <div className="keycloak-actions">
              <button className="auth-submit" type="button" onClick={onLogin}>
                Sign in to Virtual-Sathi <Icon name="arrow" size={17} />
              </button>
              <button className="auth-register-button" type="button" onClick={onRegister}>
                Create a new account
              </button>
            </div>

            <div className="auth-divider"><span /> <small>OR CONTINUE WITHOUT AN ACCOUNT</small> <span /></div>
            <button className="auth-guest-button" type="button" onClick={onGuest}>
              Continue with free chat <Icon name="arrow" size={16} />
            </button>
            <p className="auth-legal">You'll continue to the secure Keycloak sign-in page. Passwords and account credentials are handled by your identity server, not by this chat interface.</p>
            <p className="keycloak-config-hint">{keycloakHint}</p>
          </div>
          <div className="auth-card__bottom"><Icon name="leaf" size={14} /> A supportive companion, not a replacement for professional care.</div>
        </div>
      </section>
    </main>
  );
}
