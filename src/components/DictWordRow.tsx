import type { Flashcard } from '../types/lesson';
import { getArticleColorClass } from '../utils/cardHelpers';
import { useUi } from '../utils/i18n';
import { formatCardSpeechText } from '../utils/speech';
import { IconCheck, SwissFlagBadge } from './Icons';
import { SpeakButton } from './SpeakButton';

interface DictWordRowProps {
  card: Flashcard;
  colorizeArticles: boolean;
  lessonTag?: string;
  isKnown?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export function DictWordRow({
  card,
  colorizeArticles,
  lessonTag,
  isKnown = false,
  isExpanded = false,
  onToggleExpand,
}: DictWordRowProps) {
  const { t } = useUi();
  const speakText = formatCardSpeechText(card.article, card.word);
  const artColor = getArticleColorClass(card.article, colorizeArticles) || 'neutral';

  const mainContent = (
    <>
      <div className="dict-de-line">
        {card.article && <span className={`dict-art ${artColor}`}>{card.article}</span>}
        <span className="dict-word" lang="de">
          {card.word}
        </span>
        {card.wordNote && <span className="dict-note">{card.wordNote}</span>}
        {card.isSwiss && <SwissFlagBadge size={13} />}
        {isKnown && (
          <span className="dict-known-mark" title={t.knownInLessonTitle}>
            <IconCheck size={12} />
          </span>
        )}
        {lessonTag && <span className="dict-lesson-tag">{lessonTag}</span>}
      </div>
      <div className="dict-ru">{card.translationRu}</div>
    </>
  );

  return (
    <div className={`dict-row-wrap ${isExpanded ? 'expanded' : ''}`}>
      <div className="dict-row">
        {onToggleExpand ? (
          <button
            type="button"
            className="dict-main dict-main-btn"
            aria-expanded={isExpanded}
            onClick={onToggleExpand}
          >
            {mainContent}
          </button>
        ) : (
          <div className="dict-main">{mainContent}</div>
        )}
        <SpeakButton text={speakText} size={19} ariaLabel={t.speakLabel(speakText)} />
      </div>
      {isExpanded && (
        <div className="dict-example-box">
          <div className="dict-example-texts">
            <div className="dict-example-de" lang="de">
              {card.exampleDe}
            </div>
            <div className="dict-example-ru">{card.exampleRu}</div>
          </div>
          <SpeakButton
            text={card.exampleDe}
            size={18}
            ariaLabel={t.speakExampleAria(card.exampleDe)}
          />
        </div>
      )}
    </div>
  );
}
