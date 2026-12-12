import type { TranslationPack } from '../lib/advisorI18n';

interface TimeTravelSectionProps {
  pack: TranslationPack;
  pastDateInput: string;
  activeAsOf: string | null;
  isRevealing: boolean;
  outcomeText: string | null;
  onChangePastDate: (date: string) => void;
  onTestPastDate: () => void;
  onRevealActual: () => void;
}

export function TimeTravelSection({
  pack,
  pastDateInput,
  activeAsOf,
  isRevealing,
  outcomeText,
  onChangePastDate,
  onTestPastDate,
  onRevealActual
}: TimeTravelSectionProps) {
  return (
    <section
      className="board-section timetravel-section"
      id="time-travel-section"
      aria-labelledby="timetravel-heading"
    >
      <div className="section-header-row">
        <div>
          <h2 id="timetravel-heading" className="section-title">
            {pack.timeTravelTitle}
          </h2>
          <p className="panel-note">{pack.timeTravelDesc}</p>
        </div>
      </div>

      <div className="timetravel-controls">
        <div className="field-group timetravel-date-field">
          <label className="field-label" htmlFor="past-date-input">
            {pack.pastDateLabel}
          </label>
          <input
            id="past-date-input"
            className="field-input num-input"
            type="date"
            value={pastDateInput}
            min="2025-04-01"
            max="2026-03-14"
            onChange={(e) => onChangePastDate(e.target.value)}
          />
        </div>

        <div className="timetravel-btn-group">
          <button
            type="button"
            className="secondary-btn"
            onClick={onTestPastDate}
            disabled={!pastDateInput}
          >
            {pack.testPastDateBtn}
          </button>
          <button
            type="button"
            className="turmeric-btn"
            onClick={onRevealActual}
            disabled={!activeAsOf || isRevealing}
          >
            {pack.revealActualBtn}
          </button>
        </div>
      </div>

      {outcomeText && (
        <div className="actual-outcome-box">
          <h3 className="section-subhead">{pack.actualOutcomeHeading}</h3>
          <p className="actual-outcome-text">{outcomeText}</p>
        </div>
      )}
    </section>
  );
}
