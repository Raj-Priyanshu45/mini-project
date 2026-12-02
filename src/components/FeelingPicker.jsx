const feelings = [
  { id: 'overwhelmed', label: 'Overwhelmed', prompt: "I've been feeling overwhelmed lately, and I don't really know where to start." },
  { id: 'anxious', label: 'Anxious', prompt: "I'm feeling anxious. Can you help me slow down and understand what's going on?" },
  { id: 'low', label: 'A little low', prompt: "I've been feeling a little low today. I think I just need someone to listen." },
  { id: 'lonely', label: 'Lonely', prompt: "I've been feeling lonely, even when people are around. Can I talk about it?" },
  { id: 'unsure', label: 'Not sure yet', prompt: "I can't quite name what I'm feeling. Can you help me put it into words?" },
];

export default function FeelingPicker({ selected, onSelect, compact = false }) {
  return (
    <div className={`feeling-picker ${compact ? 'feeling-picker--compact' : ''}`} role="group" aria-label="Choose how you are feeling">
      {feelings.map((feeling) => (
        <button
          type="button"
          key={feeling.id}
          className={`feeling-chip ${selected === feeling.id ? 'feeling-chip--selected' : ''}`}
          aria-pressed={selected === feeling.id}
          onClick={() => onSelect(feeling)}
        >
          {feeling.label}
        </button>
      ))}
    </div>
  );
}
