import BrandMark from './BrandMark.jsx';
import FeelingPicker from './FeelingPicker.jsx';
import { Icon } from './Icons.jsx';

const starters = [
  {
    eyebrow: 'LET IT OUT',
    title: 'I have a lot on my mind',
    description: 'A place to untangle everything, without needing to explain it perfectly.',
    prompt: "I have a lot on my mind and it feels difficult to sort through everything. Can you listen?",
    icon: 'leaf',
  },
  {
    eyebrow: 'FIND SOME CALM',
    title: 'Things feel a little heavy',
    description: 'Take a pause and talk through what has been weighing on you.',
    prompt: "Things have been feeling heavy lately. Could you help me take this one step at a time?",
    icon: 'heart',
  },
  {
    eyebrow: 'MAKE SENSE OF IT',
    title: "I don't know what I feel",
    description: 'You can begin with a small thought. We can find the words together.',
    prompt: "I don't really know what I'm feeling right now. Can you help me understand it?",
    icon: 'spark',
  },
];

export default function WelcomePanel({ onPrompt, selectedFeeling, onFeelingSelect }) {
  return (
    <section className="welcome-panel" aria-labelledby="welcome-title">
      <div className="welcome-panel__mark">
        <BrandMark compact />
        <span className="welcome-panel__halo" aria-hidden="true" />
      </div>
      <p className="eyebrow"><span className="eyebrow__dot" /> YOUR SPACE, AT YOUR PACE</p>
      <h2 id="welcome-title">A softer place<br />to <em>land.</em></h2>
      <p className="welcome-panel__intro">
        Whatever today feels like, you don't have to carry every thought by yourself.
        I'm here to listen, without judgement or pressure.
      </p>

      <div className="welcome-panel__feeling">
        <span className="section-kicker">HOW DOES IT FEEL RIGHT NOW?</span>
        <FeelingPicker selected={selectedFeeling} onSelect={onFeelingSelect} />
      </div>

      <div className="starter-heading">
        <span className="section-kicker">A PLACE TO BEGIN</span>
        <span className="starter-heading__aside">Choose a thought, or write your own</span>
      </div>
      <div className="starter-grid">
        {starters.map((starter, index) => (
          <button type="button" className="starter-card" key={starter.eyebrow} onClick={() => onPrompt(starter.prompt)}>
            <span className="starter-card__top">
              <span className="starter-card__icon"><Icon name={starter.icon} size={19} /></span>
              <span className="starter-card__arrow" aria-hidden="true">↗</span>
            </span>
            <span className="starter-card__eyebrow">{starter.eyebrow}</span>
            <strong>{starter.title}</strong>
            <span className="starter-card__description">{starter.description}</span>
          </button>
        ))}
      </div>
      <p className="welcome-panel__closing"><Icon name="spark" size={14} /> You can start with just one sentence.</p>
    </section>
  );
}
