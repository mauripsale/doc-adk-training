import React, { memo, useMemo } from 'react';
import styles from './SlideCanvas.module.css';

const PY_KEYWORDS = new Set([
  'from', 'import', 'def', 'async', 'await', 'return', 'class', 'if',
  'else', 'elif', 'for', 'in', 'True', 'False', 'None', 'with', 'as',
  'try', 'except', 'raise', 'and', 'or', 'not', 'uv', 'agents-cli', 'gcloud', 'cd',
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
  const [codePart, commentPart] = splitUnquotedComment(line);
  const nodes = [];

  if (codePart) {
    const parts = codePart.split(
      /(".*?"|'.*?'|--[a-z0-9-]+|\bagents-cli\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g
    );
    for (let i = 0; i < parts.length; i++) {
      const tok = parts[i];
      if (!tok) continue;
      const prev = i > 0 ? parts[i - 1] : '';
      const afterDot = prev.endsWith('.');

      if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
        nodes.push(<span key={i} className={styles.tokStr}>{tok}</span>);
      } else if (language === 'bash' && /^--[a-z0-9-]+$/.test(tok)) {
        nodes.push(<span key={i} className={styles.tokFlag}>{tok}</span>);
      } else if (!afterDot && PY_KEYWORDS.has(tok)) {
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
  onSelectOption,
  answerRevealed = false,
  onToggleAnswer,
  laserActive = false,
  laserDotRef = null,
  onCanvasMouseMove,
}) {
  const archetype = slide?.archetype || 'bento_pillars';
  const codeLanguage = slide?.language || 'python';
  const rawCode = slide?.code || '';

  const tokenizedCodeLines = useMemo(() => {
    if (archetype !== 'code_spotlight' || !rawCode) return [];
    return rawCode
      .split('\n')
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
                {card.title}
              </h3>
              {card.description && <p className={styles.bentoDesc}>{card.description}</p>}
              {card.bullets && card.bullets.length > 0 && (
                <ul className={styles.bentoBullets}>
                  {card.bullets.map((b, bi) => (
                    <li key={bi}>{b}</li>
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
      case 'visual_story': {
        const points = (slide.points || []).slice(0, 3);
        return (
          <div className={styles.visualStoryGrid}>
            <div
              className={styles.visualFrame}
              style={slide.imageBg ? { backgroundColor: slide.imageBg } : undefined}
            >
              {imageUrl && (
                <img
                  src={imageUrl}
                  alt={slide.imageAlt || slide.title}
                  className={styles.visualImgFill}
                />
              )}
              {slide.imageCaption && (
                <div className={styles.visualCaptionTag}>{slide.imageCaption}</div>
              )}
            </div>
            <div className={styles.storyPointsStack}>
              {points.map((pt, idx) => (
                <div
                  key={idx}
                  className={`${styles.storyPointCard} ${toneClass(
                    pt.tone || (idx === 0 ? 'blue' : idx === 1 ? 'emerald' : 'neutral')
                  )}`}
                >
                  {pt.badge && <span className={styles.bentoBadge}>{pt.badge}</span>}
                  <h3 className={styles.storyPointTitle}>{pt.title}</h3>
                  <p className={styles.storyPointText}>{pt.text}</p>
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
                  {before.title || 'Before ADK'}
                </h2>
                <ul className={styles.bulletList}>
                  {(before.points || []).map((pt, i) => (
                    <li key={i} className={styles.bulletItem}>
                      <span className={styles.bulletIconBad}>✕</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`${styles.splitCard} ${styles.toneEmerald}`}>
                <h2 className={styles.splitHeadingEmerald}>
                  {after.title || 'With Google ADK 2.0'}
                </h2>
                <ul className={styles.bulletList}>
                  {(after.points || []).map((pt, i) => (
                    <li key={i} className={styles.bulletItem}>
                      <span className={styles.bulletIconGood}>✓</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {slide.takeawayBanner && (
              <div className={styles.takeawayBanner}>
                💡 {slide.takeawayBanner}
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
                    <div className={styles.archNodeTitle}>{node.title}</div>
                    <div className={styles.archNodeSub}>{node.subtitle}</div>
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
                    <h3 className={styles.archHighlightTitle}>{hl.title}</h3>
                    <p className={styles.archHighlightBody}>{hl.body}</p>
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
                    <h3 className={styles.stepTitle}>{st.label || `Step ${idx + 1}`}</h3>
                    <p className={styles.stepCaption}>{st.caption}</p>
                  </button>
                );
              })}
              {callouts.slice(0, Math.max(0, 3 - steps.length)).map((co, idx) => (
                <div key={`co-${idx}`} className={`${styles.stepCard} ${styles.toneEmerald}`}>
                  <div className={styles.stepBadge}>Key Rule</div>
                  <h3 className={styles.stepTitle}>{co.title}</h3>
                  <p className={styles.stepCaption}>{co.body}</p>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'ask_the_class': {
        const options = (slide.options || []).slice(0, 4);
        const correctIdx = typeof slide.correctIndex === 'number' ? slide.correctIndex : 0;
        return (
          <>
            <div className={styles.questionBanner}>
              <div className={styles.questionLabel}>💬 Socratic Classroom Check</div>
              <p className={styles.questionText}>{slide.question}</p>
            </div>
            <div className={styles.optionsGrid}>
              {options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isRight = answerRevealed && idx === correctIdx;
                const isMuted = answerRevealed && idx !== correctIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`${styles.optionCard} ${isSelected ? styles.optionSelected : ''} ${
                      isRight ? styles.optionCorrect : ''
                    } ${isMuted ? styles.optionWrong : ''}`}
                    onClick={() => onSelectOption?.(selectedOption === idx ? null : idx)}
                  >
                    <span className={styles.optionLetter}>{isRight ? '✓' : letters[idx]}</span>
                    <span className={styles.optionBody}>{opt}</span>
                  </button>
                );
              })}
            </div>
            <div
              className={`${styles.revealBar} ${
                answerRevealed ? styles.revealAnswerBar : styles.revealPromptBar
              }`}
            >
              <div style={{ fontSize: '15px', fontWeight: 700, lineHeight: 1.38 }}>
                {answerRevealed
                  ? `✅ ${slide.answer || `Option ${letters[correctIdx]}`}: ${slide.explanation || ''}`
                  : `💡 ${
                      slide.discussionHint ||
                      'Poll the room before revealing the architectural answer.'
                    }`}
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
              <h2 className={styles.splitHeadingCrimson}>❌ Pitfalls to Avoid</h2>
              <ul className={styles.bulletList}>
                {(slide.donts || []).map((d, i) => (
                  <li key={i} className={styles.bulletItem}>
                    <span className={styles.bulletIconBad}>✕</span>
                    <span>
                      <strong>{d.title}:</strong> {d.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${styles.splitCard} ${styles.toneEmerald}`}>
              <h2 className={styles.splitHeadingEmerald}>✅ Production Guardrails</h2>
              <ul className={styles.bulletList}>
                {(slide.dos || []).map((d, i) => (
                  <li key={i} className={styles.bulletItem}>
                    <span className={styles.bulletIconGood}>✓</span>
                    <span>
                      <strong>{d.title}:</strong> {d.detail}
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
                    <span style={{ textTransform: 'none', fontFamily: 'JetBrains Mono, monospace' }}>
                      {slide.workspacePath || 'adk-training/'}
                    </span>
                  </div>
                  <p className={styles.labGoalText}>{slide.goal}</p>
                </div>
                <div className={styles.labStepsGrid2x2}>
                  {steps.map((st, idx) => (
                    <div key={idx} className={styles.labStepCard}>
                      <span className={styles.archBadge}>STEP {idx + 1}</span>
                      <div className={styles.labStepTitle}>{st.title}</div>
                      <div className={styles.labStepDetail}>{st.detail}</div>
                    </div>
                  ))}
                </div>
                {slide.verificationCommand && (
                  <div className={styles.labCmdBar}>$ {slide.verificationCommand}</div>
                )}
              </div>
              <div
                className={styles.visualFrame}
                style={slide.imageBg ? { backgroundColor: slide.imageBg } : undefined}
              >
                <img
                  src={imageUrl}
                  alt={slide.imageAlt || 'Hands-on Lab Architecture'}
                  className={styles.visualImgFill}
                />
                {slide.imageCaption && (
                  <div className={styles.visualCaptionTag}>{slide.imageCaption}</div>
                )}
              </div>
            </div>
          );
        }

        return (
          <>
            <div className={styles.labMissionBox}>
              <div className={styles.labMetaTag}>
                🧪 Hands-On Challenge Lab • {slide.estimatedMinutes || 30} Minutes • Workspace:{' '}
                {slide.workspacePath || 'adk-training/'}
              </div>
              <p className={styles.labGoalText}>{slide.goal}</p>
            </div>
            <div
              className={styles.labStepsRow}
              style={{ gridTemplateColumns: `repeat(${Math.max(1, steps.length)}, 1fr)` }}
            >
              {steps.map((st, idx) => (
                <div key={idx} className={styles.labStepCard}>
                  <span className={styles.archBadge}>STEP {idx + 1}</span>
                  <div className={styles.labStepTitle}>{st.title}</div>
                  <div className={styles.labStepDetail}>{st.detail}</div>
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
                  <h3 className={styles.debriefTitle}>{tk.title}</h3>
                  <p className={styles.debriefBody}>{tk.body}</p>
                </div>
              ))}
            </div>
            {slide.nextModuleTeaser && (
              <div className={styles.nextTeaserBox}>🚀 Up Next → {slide.nextModuleTeaser}</div>
            )}
          </>
        );
      }

      case 'bento_pillars':
      default: {
        const cards = slide.cards || [];
        if (imageUrl && slide.imageLayout === 'top_banner') {
          return (
            <div className={styles.bentoTopVisualStack}>
              <div
                className={styles.bentoTopBannerFrame}
                style={slide.imageBg ? { backgroundColor: slide.imageBg } : undefined}
              >
                <img
                  src={imageUrl}
                  alt={slide.imageAlt || slide.title}
                  className={styles.visualImgCover}
                />
              </div>
              {renderBentoCards(cards, false)}
            </div>
          );
        }
        if (imageUrl) {
          return (
            <div className={styles.bentoLeftVisualSplit}>
              <div
                className={styles.visualFrame}
                style={slide.imageBg ? { backgroundColor: slide.imageBg } : undefined}
              >
                <img
                  src={imageUrl}
                  alt={slide.imageAlt || slide.title}
                  className={styles.visualImgFill}
                />
                {slide.imageCaption && (
                  <div className={styles.visualCaptionTag}>{slide.imageCaption}</div>
                )}
              </div>
              {renderBentoCards(cards, true)}
            </div>
          );
        }
        return renderBentoCards(cards, false);
      }
    }
  };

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
                <h1 className={styles.coverTitle}>{slide.title || deck.title}</h1>
                <p className={styles.coverSubtitle}>{slide.subtitle}</p>
                {slide.objectives && slide.objectives.length > 0 && (
                  <>
                    <div className={styles.objSectionLabel}>Session Goals</div>
                    <div className={styles.coverObjList}>
                      {slide.objectives.slice(0, 3).map((obj, idx) => (
                        <div key={idx} className={styles.coverObjPill}>
                          <span className={styles.objNum}>0{idx + 1}</span>
                          <div className={styles.objText}>{obj}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <div className={styles.coverHeroFrame}>
                <img
                  src={imageUrl}
                  alt={slide.imageAlt || deck.title}
                  className={styles.visualImgCover}
                />
              </div>
            </div>
          ) : (
            <>
              <h1 className={styles.coverTitle}>{slide.title || deck.title}</h1>
              <p className={styles.coverSubtitle}>{slide.subtitle}</p>
              {slide.objectives && slide.objectives.length > 0 && (
                <>
                  <div className={styles.objSectionLabel}>Session Learning Objectives</div>
                  <div className={styles.objGrid}>
                    {slide.objectives.slice(0, 3).map((obj, idx) => (
                      <div key={idx} className={styles.objCard}>
                        <span className={styles.objNum}>0{idx + 1}</span>
                        <div className={styles.objText}>{obj}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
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
            <h1 className={styles.slideTitle}>{slide.title}</h1>
            {slide.subtitle && <p className={styles.slideSubtitle}>{slide.subtitle}</p>}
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
