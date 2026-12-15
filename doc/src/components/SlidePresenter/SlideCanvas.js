import React, { memo, useMemo } from 'react';
import styles from './SlideCanvas.module.css';

const PY_KEYWORDS = new Set([
  'from', 'import', 'def', 'async', 'await', 'return', 'class', 'if',
  'else', 'elif', 'for', 'while', 'break', 'continue', 'pass', 'yield',
  'in', 'is', 'lambda', 'True', 'False', 'None', 'with', 'as',
  'try', 'except', 'raise', 'and', 'or', 'not',
]);

const BASH_KEYWORDS = new Set([
  'uv', 'uvx', 'adk', 'google-agents-cli', 'agents-cli', 'gcloud', 'kubectl',
  'bq', 'jq', 'cat', 'python3', 'test', 'cd', 'curl', 'echo', 'export',
  'SELECT', 'FROM', 'WHERE', 'GROUP', 'BY', 'ORDER', 'AS', 'SUM', 'AVG', 'ROUND', 'COUNT', 'DESC',
]);

function toneClass(tone) {
  switch (tone) {
    case 'blue':
      return styles.toneBlue;
    case 'emerald':
      return styles.toneEmerald;
    case 'crimson':
      return styles.toneCrimson;
    case 'amber':
      return styles.toneAmber;
    default:
      return styles.toneNeutral;
  }
}

function calloutToneClass(tone) {
  switch (tone) {
    case 'emerald':
      return styles.calloutEmerald;
    case 'crimson':
      return styles.calloutCrimson;
    case 'amber':
      return styles.calloutAmber;
    default:
      return '';
  }
}

/**
 * Strips inline Markdown markers (** and `) for plain-text button labels.
 */
export function stripRichMarkers(text) {
  return String(text || '').replace(/(\*\*|\*|`)/g, '');
}

const RICH_MD_SPLIT_RE = /(\*\*(?:`[^`]+`|[^*])+\*\*|`[^`]+`|\*[^*\s][^*]*?\*)/g;
const MD_HEADING_RE = /^(\s*#{1,6}\s+)(.*)$/;
const MD_ALWAYS_RE = /^(\s*-\s+Always:)(\s*.*)$/i;
const MD_ASK_RE = /^(\s*-\s+Ask first:)(\s*.*)$/i;
const MD_NEVER_RE = /^(\s*-\s+Never:)(\s*.*)$/i;
const MD_TASK_META_RE = /^(\s*-\s+(?:\[[ xX]\]\s+Task\s+\d+:|Acceptance:|Verify:|Files:|[A-Za-z ]+:))(\s*.*)$/;
const MD_YAML_FENCE_RE = /^\s*---\s*$/;
const MD_YAML_KEY_RE = /^(\s*[A-Za-z0-9_-]+:)(\s*.*)$/;
const MD_STEP_RE = /^(\s*Step\s+\d+:)(\s*.*)$/;

function renderMdInlineCode(text, keyPrefix) {
  return String(text || '')
    .split(/(`[^`]+`)/g)
    .filter(Boolean)
    .map((seg, i) =>
      seg.startsWith('`') ? (
        <span key={`${keyPrefix}-${i}`} className={styles.tokStr}>
          {seg}
        </span>
      ) : (
        <React.Fragment key={`${keyPrefix}-${i}`}>{seg}</React.Fragment>
      )
    );
}

/**
 * Renders inline **bold** (including nested `code`), *italic*, and `code` tokens.
 */
export function renderRichText(text, isDarkCover = false) {
  if (!text) return null;
  const boldCls = isDarkCover ? styles.coverRichBold : styles.richBold;
  const codeCls = isDarkCover ? styles.coverRichCode : styles.richCode;
  const parts = String(text).split(RICH_MD_SPLIT_RE);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      const subParts = inner.split(/(`[^`]+`)/g);
      return (
        <strong key={idx} className={boldCls}>
          {subParts.map((sp, sIdx) => {
            if (!sp) return null;
            if (sp.startsWith('`') && sp.endsWith('`') && sp.length > 2) {
              return (
                <code key={sIdx} className={codeCls}>
                  {sp.slice(1, -1)}
                </code>
              );
            }
            return <React.Fragment key={sIdx}>{sp}</React.Fragment>;
          })}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className={codeCls}>
          {part.slice(1, -1).replace(/\*\*/g, '')}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function computeCalloutLayout(callouts) {
  const placed = [];
  return (callouts || []).slice(0, 4).map((co) => {
    const label = String(co.label || '').trim();
    const halfWPct = Math.min(44, Math.max(8.5, label.length * 0.66 + 3.5));
    const pillHPct = 8.0;
    const rawX = Number(co.x ?? 0.5) * 100;
    const rawY = Number(co.y ?? 0.5) * 100;
    const xPct = Math.max(halfWPct + 2, Math.min(98 - halfWPct, rawX));
    let yPct = Math.max(pillHPct / 2 + 2.5, Math.min(97.5 - pillHPct / 2, rawY));

    for (let iter = 0; iter < 8; iter++) {
      const l = xPct - halfWPct;
      const r = xPct + halfWPct;
      const t = yPct - pillHPct / 2;
      const b = yPct + pillHPct / 2;
      const hit = placed.find(
        (p) => l < p.r + 1.5 && r > p.l - 1.5 && t < p.b + 1.5 && b > p.t - 1.5
      );
      if (!hit) break;
      if (hit.b + pillHPct / 2 + 2 <= 96.5) {
        yPct = hit.b + pillHPct / 2 + 2;
      } else {
        yPct = Math.max(pillHPct / 2 + 2.5, hit.t - pillHPct / 2 - 2);
      }
    }

    placed.push({
      l: xPct - halfWPct,
      r: xPct + halfWPct,
      t: yPct - pillHPct / 2,
      b: yPct + pillHPct / 2,
    });
    return { ...co, label, xPct, yPct };
  });
}

function AnnotatedStoryboardCard({ slide, imagePriority = 'high' }) {
  const imageUrl = slide.imageUrl || '';
  const laidOutCallouts = useMemo(
    () => computeCalloutLayout(slide.imageCallouts),
    [slide.imageCallouts]
  );
  const caption = slide.sceneTakeaway || slide.imageCaption || '';

  return (
    <div className={styles.storyboardCard}>
      <div
        className={styles.storyboardBox16x9}
        style={slide.imageBg ? { backgroundColor: slide.imageBg } : undefined}
      >
        {imageUrl && (
          <img
            key={imageUrl}
            src={imageUrl}
            alt={stripRichMarkers(slide.imageAlt || slide.title)}
            width={1376}
            height={768}
            decoding="async"
            className={styles.storyboardImg}
            fetchPriority={imagePriority}
          />
        )}
        {laidOutCallouts.map((co, idx) => (
          <div
            key={idx}
            className={`${styles.calloutPill} ${calloutToneClass(co.tone)}`}
            style={{ left: `${co.xPct}%`, top: `${co.yPct}%` }}
          >
            <span className={styles.calloutDot} />
            <span>{co.label}</span>
          </div>
        ))}
      </div>
      {caption && (
        <div className={styles.sceneTakeawayBox}>
          <span className={styles.sceneTakeawayLabel}>
            {slide.sceneTakeawayLabel || 'Visual Key'}
          </span>
          <p className={styles.sceneTakeawayText}>{renderRichText(caption)}</p>
        </div>
      )}
    </div>
  );
}

function splitUnquotedComment(line) {
  let inSingle = false;
  let inDouble = false;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && (inSingle || inDouble)) {
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === '#' && !inSingle && !inDouble) {
      return [line.slice(0, i), line.slice(i)];
    }
  }
  return [line, ''];
}

function renderCodeLineTokens(line, language = 'python') {
  if (language === 'markdown') {
    const hMatch = MD_HEADING_RE.exec(line);
    if (hMatch) {
      return [<span key="md-h" className={styles.tokFlag}>{line}</span>];
    }
    const alwaysMatch = MD_ALWAYS_RE.exec(line);
    if (alwaysMatch) {
      return [
        <span key="md-a1" className={styles.tokMdAlways}>{alwaysMatch[1]}</span>,
        <React.Fragment key="md-a2">{alwaysMatch[2]}</React.Fragment>,
      ];
    }
    const askMatch = MD_ASK_RE.exec(line);
    if (askMatch) {
      return [
        <span key="md-k1" className={styles.tokMdAsk}>{askMatch[1]}</span>,
        <React.Fragment key="md-k2">{askMatch[2]}</React.Fragment>,
      ];
    }
    const neverMatch = MD_NEVER_RE.exec(line);
    if (neverMatch) {
      return [
        <span key="md-n1" className={styles.tokMdNever}>{neverMatch[1]}</span>,
        <React.Fragment key="md-n2">{neverMatch[2]}</React.Fragment>,
      ];
    }
    const taskMatch = MD_TASK_META_RE.exec(line);
    if (taskMatch) {
      return [
        <span key="md-t1" className={styles.tokKw}>{taskMatch[1]}</span>,
        ...renderMdInlineCode(taskMatch[2], 'md-t2'),
      ];
    }
    if (MD_YAML_FENCE_RE.test(line)) {
      return [<span key="md-yf" className={styles.tokComment}>{line}</span>];
    }
    const stepMatch = MD_STEP_RE.exec(line);
    if (stepMatch) {
      return [
        <span key="md-st" className={styles.tokFlag}>{stepMatch[1]}</span>,
        ...renderMdInlineCode(stepMatch[2], 'md-sv'),
      ];
    }
    const yamlKeyMatch = MD_YAML_KEY_RE.exec(line);
    if (yamlKeyMatch) {
      return [
        <span key="md-yk" className={styles.tokKw}>{yamlKeyMatch[1]}</span>,
        ...renderMdInlineCode(yamlKeyMatch[2], 'md-yv'),
      ];
    }
    return renderMdInlineCode(line, 'md-ln');
  }

  if (language === 'json') {
    const jParts = line
      .split(/("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?)/g)
      .filter(Boolean);
    return jParts.map((tok, idx) => {
      const rest = jParts.slice(idx + 1).join('').trimStart();
      if (tok.startsWith('"') && rest.startsWith(':')) {
        return <span key={idx} className={styles.tokKw}>{tok}</span>;
      }
      if (tok.startsWith('"')) {
        return <span key={idx} className={styles.tokStr}>{tok}</span>;
      }
      if (tok === 'true' || tok === 'false' || tok === 'null' || /^-?\d/.test(tok)) {
        return <span key={idx} className={styles.tokFlag}>{tok}</span>;
      }
      return <React.Fragment key={idx}>{tok}</React.Fragment>;
    });
  }

  const [codePart, commentPart] = splitUnquotedComment(line);
  const nodes = [];

  if (codePart) {
    const kwSet = language === 'bash' ? BASH_KEYWORDS : PY_KEYWORDS;
    const parts = codePart.split(
      /([fFrRbBuU]{0,2}""".*?"""|[fFrRbBuU]{0,2}'''.*?'''|[fFrRbBuU]{0,2}"(?:\\.|[^"\\])*"|[fFrRbBuU]{0,2}'(?:\\.|[^'\\])*'|--[a-z0-9_-]+|@[A-Za-z_][A-Za-z0-9_.]*|(?<![\w-])(?:google-)?agents-cli(?![\w-])|\b[A-Za-z_][A-Za-z0-9_]*\b)/g
    );
    for (let i = 0; i < parts.length; i++) {
      const tok = parts[i];
      if (!tok) continue;
      const prev = i > 0 ? parts[i - 1] : '';
      const afterDot = prev.endsWith('.');

      if (/^[fFrRbBuU]{0,2}(?:""".*"""|'''.*'''|".*"|'.*')$/.test(tok)) {
        nodes.push(<span key={i} className={styles.tokStr}>{tok}</span>);
      } else if ((language === 'bash' && /^--[a-z0-9_-]+$/.test(tok)) || (language === 'python' && tok.startsWith('@'))) {
        nodes.push(<span key={i} className={styles.tokFlag}>{tok}</span>);
      } else if (!afterDot && kwSet.has(tok)) {
        nodes.push(<span key={i} className={styles.tokKw}>{tok}</span>);
      } else {
        nodes.push(<React.Fragment key={i}>{tok}</React.Fragment>);
      }
    }
  }

  if (commentPart) {
    nodes.push(
      <span key="cmt" className={styles.tokComment}>
        {commentPart}
      </span>
    );
  }

  return nodes;
}

function hasLongWord(text, threshold = 22) {
  if (!text) return false;
  return String(text)
    .split(/\s+/)
    .some((token) => token.length > threshold);
}

const SlideCanvas = memo(function SlideCanvas({
  deck,
  slide,
  slideIndex = 0,
  totalSlides = 1,
  theme = 'light',
  spotlightIndex = -1,
  onSelectSpotlight,
  selectedOption = null,
  selectedOptions = null,
  onSelectOption,
  answerRevealed = false,
  onToggleAnswer,
  laserActive = false,
  laserDotRef = null,
  onCanvasMouseMove,
  isSecondaryPreview = false,
}) {
  const archetype = slide?.archetype || 'bento_pillars';
  const imgPriority = isSecondaryPreview ? 'low' : 'high';
  const codeLanguage = slide?.language || 'python';
  const rawCode = slide?.code || '';

  const tokenizedCodeLines = useMemo(() => {
    if (archetype !== 'code_spotlight' || !rawCode) return [];
    return rawCode
      .replace(/\r?\n$/, '')
      .split(/\r?\n/)
      .slice(0, 20)
      .map((ln) => renderCodeLineTokens(ln, codeLanguage));
  }, [archetype, rawCode, codeLanguage]);

  if (!slide || !deck) return null;

  const letters = ['A', 'B', 'C', 'D'];
  const imageUrl = slide.imageUrl || '';

  const renderBentoCards = (cards, stacked = false) => {
    const list = cards.slice(0, 4);
    const gridCls = stacked
      ? styles.bentoRightStack
      : list.length === 4
        ? styles.bentoGrid4
        : list.length === 2
          ? styles.bentoGrid2
          : styles.bentoGrid3;

    return (
      <div className={gridCls}>
        {list.map((card, idx) => {
          const compactTitle = !stacked && hasLongWord(card.title, 22);
          return (
            <div key={idx} className={`${styles.bentoCard} ${toneClass(card.tone)}`}>
              {card.badge && <span className={styles.bentoBadge}>{card.badge}</span>}
              <h3
                className={`${styles.bentoTitle} ${
                  compactTitle ? styles.bentoTitleCompact : ''
                }`}
              >
                {renderRichText(card.title)}
              </h3>
              {card.description && (
                <p className={styles.bentoDesc}>{renderRichText(card.description)}</p>
              )}
              {card.bullets && card.bullets.length > 0 && (
                <ul className={styles.bentoBullets}>
                  {card.bullets.map((b, bi) => (
                    <li key={bi}>{renderRichText(b)}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderBody = () => {
    switch (archetype) {
      case 'story_scene':
      case 'visual_story': {
        const points = (slide.points || []).slice(0, 3);
        return (
          <div className={styles.visualStoryGrid}>
            <AnnotatedStoryboardCard slide={slide} imagePriority={imgPriority} />
            <div className={styles.storyPointsStack}>
              {points.map((pt, idx) => (
                <div
                  key={idx}
                  className={`${styles.storyPointCard} ${toneClass(
                    pt.tone || (idx === 0 ? 'blue' : idx === 1 ? 'emerald' : 'neutral')
                  )}`}
                >
                  <div className={styles.storyPointHeader}>
                    {pt.badge && <span className={styles.bentoBadge}>{pt.badge}</span>}
                    <h3 className={styles.storyPointTitle}>{renderRichText(pt.title)}</h3>
                  </div>
                  <p className={styles.storyPointText}>{renderRichText(pt.text)}</p>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'problem_hook': {
        const before = slide.before || {};
        const after = slide.after || {};
        return (
          <>
            <div className={styles.twoColSplit}>
              <div className={`${styles.splitCard} ${styles.toneCrimson}`}>
                <h2 className={styles.splitHeadingCrimson}>
                  {renderRichText(before.title || 'Why the Naive Approach Breaks')}
                </h2>
                <ul className={styles.bulletList}>
                  {(before.points || []).map((pt, i) => (
                    <li key={i} className={styles.bulletItem}>
                      <span className={styles.bulletIconBad}>✕</span>
                      <span>{renderRichText(pt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`${styles.splitCard} ${styles.toneEmerald}`}>
                <h2 className={styles.splitHeadingEmerald}>
                  {renderRichText(after.title || 'The Engineering Shift in ADK 2.0')}
                </h2>
                <ul className={styles.bulletList}>
                  {(after.points || []).map((pt, i) => (
                    <li key={i} className={styles.bulletItem}>
                      <span className={styles.bulletIconGood}>✓</span>
                      <span>{renderRichText(pt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {slide.takeawayBanner && (
              <div className={styles.takeawayBanner}>
                💡 {renderRichText(slide.takeawayBanner)}
              </div>
            )}
          </>
        );
      }

      case 'architecture_flow': {
        const nodes = slide.nodes || [];
        const highlights = slide.highlights || [];
        const isCompact = nodes.length >= 5;
        return (
          <>
            <div className={`${styles.archFlowRow} ${isCompact ? styles.archFlowCompact : ''}`}>
              {nodes.map((node, i) => (
                <React.Fragment key={node.id || i}>
                  <div className={`${styles.archNode} ${toneClass(node.tone || (i % 2 === 0 ? 'blue' : 'neutral'))}`}>
                    <span className={styles.archBadge}>{node.badge || `STEP ${i + 1}`}</span>
                    <div className={styles.archNodeTitle}>{renderRichText(node.title)}</div>
                    <div className={styles.archNodeSub}>{renderRichText(node.subtitle)}</div>
                  </div>
                  {i < nodes.length - 1 && (
                    <div className={styles.archArrow} aria-hidden="true">→</div>
                  )}
                </React.Fragment>
              ))}
            </div>
            {highlights.length > 0 && (
              <div className={styles.archHighlightsGrid}>
                {highlights.slice(0, 3).map((hl, i) => (
                  <div key={i} className={styles.archHighlightCard}>
                    <h3 className={styles.archHighlightTitle}>{renderRichText(hl.title)}</h3>
                    <p className={styles.archHighlightBody}>{renderRichText(hl.body)}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        );
      }

      case 'code_spotlight': {
        const steps = slide.spotlightSteps || [];
        const callouts = slide.callouts || [];
        const activeStep =
          spotlightIndex >= 0 && spotlightIndex < steps.length ? steps[spotlightIndex] : null;
        const activeStart = activeStep?.lines?.[0] ?? -1;
        const activeEnd = activeStep?.lines?.[1] ?? activeStart;

        return (
          <div className={styles.codeLayout}>
            <div className={styles.ideBox}>
              <div className={styles.ideHeader}>
                <span className={styles.trafficDots}>
                  <span className={styles.dotRed} />
                  <span className={styles.dotYellow} />
                  <span className={styles.dotGreen} />
                </span>
                <span className={styles.ideFilename}>
                  {slide.filename || `${codeLanguage} walkthrough`}
                </span>
              </div>
              <pre
                className={`${styles.codePre} ${
                  tokenizedCodeLines.length > 15 ? styles.codePreCompact : ''
                }`}
              >
                {tokenizedCodeLines.map((tokens, idx) => {
                  const lineNo = idx + 1;
                  const isHighlighted = activeStep && lineNo >= activeStart && lineNo <= activeEnd;
                  const isDimmed = activeStep && !isHighlighted;
                  return (
                    <div
                      key={idx}
                      className={`${styles.codeLine} ${isHighlighted ? styles.codeLineActive : ''} ${
                        isDimmed ? styles.codeLineDimmed : ''
                      }`}
                    >
                      <span className={styles.lineNum}>{lineNo}</span>
                      <span className={styles.lineContent}>{tokens}</span>
                    </div>
                  );
                })}
              </pre>
            </div>
            <div className={styles.spotlightSide}>
              {steps.map((st, idx) => {
                const l0 = st.lines?.[0] || 1;
                const l1 = st.lines?.[1] || l0;
                const isCurr = spotlightIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`${styles.stepCard} ${isCurr ? styles.stepCardActive : ''}`}
                    onClick={() => onSelectSpotlight?.(isCurr ? -1 : idx)}
                  >
                    <div className={styles.stepBadge}>
                      {l0 === l1 ? `Line ${l0}` : `Lines ${l0}–${l1}`} • Press ↓
                    </div>
                    <h3 className={styles.stepTitle}>{renderRichText(st.label || `Step ${idx + 1}`)}</h3>
                    <p className={styles.stepCaption}>{renderRichText(st.caption)}</p>
                  </button>
                );
              })}
              {callouts.slice(0, Math.max(0, 3 - steps.length)).map((co, idx) => (
                <div key={`co-${idx}`} className={`${styles.stepCard} ${styles.toneEmerald}`}>
                  <div className={styles.stepBadge}>Engineering Rule</div>
                  <h3 className={styles.stepTitle}>{renderRichText(co.title)}</h3>
                  <p className={styles.stepCaption}>{renderRichText(co.body)}</p>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'ask_the_class': {
        const options = (slide.options || []).slice(0, 4);
        const correctIdx = typeof slide.correctIndex === 'number' ? slide.correctIndex : 0;
        const multiSelection = Array.isArray(selectedOptions)
          ? selectedOptions
          : Array.isArray(selectedOption)
            ? selectedOption
            : null;
        return (
          <>
            <div className={styles.questionBanner}>
              <div className={styles.questionLabel}>💬 Socratic Classroom Case</div>
              <p className={styles.questionText}>{renderRichText(slide.question)}</p>
            </div>
            <div className={styles.optionsGrid}>
              {options.map((opt, idx) => {
                const isSelected =
                  multiSelection !== null ? multiSelection.includes(idx) : selectedOption === idx;
                const isRight = answerRevealed && idx === correctIdx;
                const isWrongVoted = answerRevealed && idx !== correctIdx && isSelected;
                const isWrongUnvoted = answerRevealed && idx !== correctIdx && !isSelected;
                const isUnvotedPreReveal = !answerRevealed && !isSelected;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-pressed={isSelected}
                    className={`${styles.optionCard} ${
                      !answerRevealed && isSelected ? styles.optionSelected : ''
                    } ${isRight ? styles.optionCorrect : ''} ${
                      isWrongVoted ? styles.optionWrongVoted : ''
                    } ${isWrongUnvoted ? styles.optionWrong : ''}`}
                    onClick={() => {
                      if (multiSelection !== null) {
                        const nextList = isSelected
                          ? multiSelection.filter((item) => item !== idx)
                          : [...multiSelection, idx].sort((a, b) => a - b);
                        onSelectOption?.(nextList, idx);
                      } else {
                        onSelectOption?.(selectedOption === idx ? null : idx);
                      }
                    }}
                  >
                    <span
                      className={`${styles.optionLetter} ${
                        isUnvotedPreReveal ? styles.optionLetterMuted : ''
                      }`}
                    >
                      {letters[idx]}
                    </span>
                    <span className={styles.optionBody}>{renderRichText(opt)}</span>
                    {(isRight || isSelected) && (
                      <span className={styles.optionBadges}>
                        {isRight && <span className={styles.optionCorrectBadge}>✅ Correct</span>}
                        {isSelected && <span className={styles.optionVotedBadge}>🙋 Voted</span>}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div
              className={`${styles.revealBar} ${
                answerRevealed ? styles.revealAnswerBar : styles.revealPromptBar
              }`}
            >
              <div style={{ fontSize: '14.2px', fontWeight: 600, lineHeight: 1.4 }}>
                {answerRevealed ? (
                  <>
                    <strong>✅ {renderRichText(slide.answer || `Option ${letters[correctIdx]}`)}:</strong>{' '}
                    {renderRichText(slide.explanation || '')}
                  </>
                ) : (
                  <>
                    💡 {renderRichText(slide.discussionHint || 'Poll the room before revealing the architectural answer.')}
                  </>
                )}
              </div>
              {onToggleAnswer && (
                <button type="button" className={styles.revealBtn} onClick={onToggleAnswer}>
                  {answerRevealed ? 'Hide Answer' : 'Reveal Answer (Space)'}
                </button>
              )}
            </div>
          </>
        );
      }

      case 'gotchas_comparison': {
        return (
          <div className={styles.twoColSplit}>
            <div className={`${styles.splitCard} ${styles.toneCrimson}`}>
              <h2 className={styles.splitHeadingCrimson}>❌ Real-World Traps (Avoid)</h2>
              <ul className={styles.bulletList}>
                {(slide.donts || []).map((d, i) => (
                  <li key={i} className={styles.bulletItem}>
                    <span className={styles.bulletIconBad}>✕</span>
                    <span>
                      <strong>{renderRichText(d.title)}:</strong> {renderRichText(d.detail)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${styles.splitCard} ${styles.toneEmerald}`}>
              <h2 className={styles.splitHeadingEmerald}>✅ Production Engineering Rules</h2>
              <ul className={styles.bulletList}>
                {(slide.dos || []).map((d, i) => (
                  <li key={i} className={styles.bulletItem}>
                    <span className={styles.bulletIconGood}>✓</span>
                    <span>
                      <strong>{renderRichText(d.title)}:</strong> {renderRichText(d.detail)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      }

      case 'lab_briefing': {
        const steps = (slide.steps || []).slice(0, 4);
        if (imageUrl) {
          return (
            <div className={styles.labSplitGrid}>
              <div className={styles.labLeftCol}>
                <div className={styles.labMissionBox}>
                  <div className={styles.labMetaTag}>
                    🧪 Hands-On Lab • {slide.estimatedMinutes || 30} Min •{' '}
                    <span style={{ textTransform: 'none', letterSpacing: 'normal', fontFamily: 'JetBrains Mono, monospace' }}>
                      {slide.workspacePath || 'adk-training/'}
                    </span>
                  </div>
                  <p className={styles.labGoalText}>{renderRichText(slide.goal)}</p>
                </div>
                <div className={styles.labStepsGrid2x2}>
                  {steps.map((st, idx) => (
                    <div key={idx} className={styles.labStepCard}>
                      <span className={styles.archBadge}>STEP {idx + 1}</span>
                      <div className={styles.labStepTitle}>{renderRichText(st.title)}</div>
                      <div className={styles.labStepDetail}>{renderRichText(st.detail)}</div>
                    </div>
                  ))}
                </div>
                {slide.verificationCommand && (
                  <div className={styles.labCmdBar}>$ {slide.verificationCommand}</div>
                )}
              </div>
              <AnnotatedStoryboardCard slide={slide} imagePriority={imgPriority} />
            </div>
          );
        }

        return (
          <>
            <div className={styles.labMissionBox}>
              <div className={styles.labMetaTag}>
                🧪 Hands-On Challenge Lab • {slide.estimatedMinutes || 30} Minutes
              </div>
              <p className={styles.labGoalText}>{renderRichText(slide.goal)}</p>
            </div>
            <div
              className={styles.labStepsRow}
              style={{ gridTemplateColumns: `repeat(${Math.max(1, steps.length)}, 1fr)` }}
            >
              {steps.map((st, idx) => (
                <div key={idx} className={styles.labStepCard}>
                  <span className={styles.archBadge}>STEP {idx + 1}</span>
                  <div className={styles.labStepTitle}>{renderRichText(st.title)}</div>
                  <div className={styles.labStepDetail}>{renderRichText(st.detail)}</div>
                </div>
              ))}
            </div>
            {slide.verificationCommand && (
              <div className={styles.labCmdBar}>$ {slide.verificationCommand}</div>
            )}
          </>
        );
      }

      case 'debrief': {
        const takeaways = (slide.takeaways || []).slice(0, 4);
        return (
          <>
            <div
              className={styles.debriefGrid}
              style={{ gridTemplateColumns: `repeat(${Math.max(1, takeaways.length)}, 1fr)` }}
            >
              {takeaways.map((tk, idx) => (
                <div key={idx} className={`${styles.debriefCard} ${styles.toneNeutral}`}>
                  <span className={styles.objNum}>0{idx + 1}</span>
                  <h3 className={styles.debriefTitle}>{renderRichText(tk.title)}</h3>
                  <p className={styles.debriefBody}>{renderRichText(tk.body)}</p>
                </div>
              ))}
            </div>
            {slide.nextModuleTeaser && (
              <div className={styles.nextTeaserBox}>
                🚀 Up Next → {renderRichText(slide.nextModuleTeaser, true)}
              </div>
            )}
          </>
        );
      }

      case 'bento_pillars':
      default: {
        const cards = slide.cards || [];
        if (imageUrl) {
          return (
            <div className={styles.bentoLeftVisualSplit}>
              <AnnotatedStoryboardCard slide={slide} imagePriority={imgPriority} />
              {renderBentoCards(cards, true)}
            </div>
          );
        }
        return renderBentoCards(cards, false);
      }
    }
  };

  const coverCallouts = useMemo(
    () => (archetype === 'cover' ? computeCalloutLayout(slide?.imageCallouts) : []),
    [archetype, slide?.imageCallouts]
  );

  return (
    <div
      className={`${styles.canvas} ${theme === 'dark' ? styles.themeDark : styles.themeLight}`}
      onMouseMove={onCanvasMouseMove}
    >
      {archetype === 'cover' ? (
        <div className={styles.coverWrap}>
          <div className={styles.coverStripe} />
          <div className={styles.coverTopRow}>
            <span className={styles.coverKicker}>
              {slide.kicker || `Part ${deck.partNumber} • Module ${deck.moduleNumber}`}
            </span>
            <span className={styles.coverMetaPill}>
              {deck.durationMinutes || 45} MIN • {slide.modelBadge || 'gemini-3.8-flash'}
            </span>
          </div>

          {imageUrl ? (
            <div className={styles.coverHeroSplit}>
              <div className={styles.coverLeftCol}>
                <h1 className={styles.coverTitle}>{renderRichText(slide.title || deck.title, true)}</h1>
                <p className={styles.coverSubtitle}>{renderRichText(slide.subtitle, true)}</p>
                {slide.objectives && slide.objectives.length > 0 && (
                  <>
                    <div className={styles.objSectionLabel}>The 5-Act Classroom Journey</div>
                    <div className={styles.coverObjList}>
                      {slide.objectives.slice(0, 3).map((obj, idx) => (
                        <div key={idx} className={styles.coverObjPill}>
                          <span className={styles.objNum}>0{idx + 1}</span>
                          <div className={styles.objText}>{renderRichText(obj, true)}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <div className={styles.coverRightCol}>
                <div className={styles.coverHeroFrame}>
                  <img
                    key={imageUrl}
                    src={imageUrl}
                    alt={stripRichMarkers(slide.imageAlt || deck.title)}
                    width={1376}
                    height={768}
                    decoding="async"
                    className={styles.storyboardImg}
                    fetchPriority={imgPriority}
                  />
                  {coverCallouts.map((co, idx) => (
                    <div
                      key={idx}
                      className={`${styles.calloutPill} ${calloutToneClass(co.tone)}`}
                      style={{ left: `${co.xPct}%`, top: `${co.yPct}%` }}
                    >
                      <span className={styles.calloutDot} />
                      <span>{co.label}</span>
                    </div>
                  ))}
                </div>
                {slide.imageCaption && (
                  <div className={styles.coverCaptionBar}>{renderRichText(slide.imageCaption, true)}</div>
                )}
              </div>
            </div>
          ) : (
            <>
              <h1 className={styles.coverTitle}>{renderRichText(slide.title || deck.title, true)}</h1>
              <p className={styles.coverSubtitle}>{renderRichText(slide.subtitle, true)}</p>
            </>
          )}

          <div className={styles.coverFooter}>
            <span>Google ADK 2.0: From Zero to Hero • Classroom Presentation</span>
            <span>
              {slideIndex + 1} / {totalSlides}
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className={styles.topBar} />
          <div className={styles.slideInner}>
            <div className={styles.headerMeta}>
              <span className={styles.partTag}>
                Part {deck.partNumber}: {deck.partTitle} • Module {deck.moduleNumber}
              </span>
              <span className={styles.archetypePill}>
                {slide.subtitlePill || archetype.replace(/_/g, ' ')}
              </span>
            </div>
            <h1 className={styles.slideTitle}>{renderRichText(slide.title)}</h1>
            {slide.narrativeLead ? (
              <p className={styles.narrativeLead}>{renderRichText(slide.narrativeLead)}</p>
            ) : (
              slide.subtitle && <p className={styles.slideSubtitle}>{renderRichText(slide.subtitle)}</p>
            )}
            <div className={styles.bodyArea}>{renderBody()}</div>
            <div className={styles.footerRow}>
              <span>Google ADK 2.0: From Zero to Hero • {deck.title}</span>
              <span className={styles.pageCounter}>
                {slideIndex + 1} / {totalSlides}
              </span>
            </div>
          </div>
        </>
      )}

      {laserActive && <div ref={laserDotRef} className={styles.laserDot} aria-hidden="true" />}
    </div>
  );
});

export default SlideCanvas;
