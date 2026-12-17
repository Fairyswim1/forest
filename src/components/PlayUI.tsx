import { TURN_SECONDS } from '../types/game'
import type { ReactNode, RefObject } from 'react'
import { CurrentCardPanel } from './CurrentCardPanel'
import { PlayHud } from './hud/PlayHud'
import { ControlActions } from './hud/ControlActions'
import { HudTimerPanel } from './hud/HudTimerPanel'

export { PlayHud }

interface CurrentCardProps {
  value: import('../types/card').CardValue | null
  displayLabel?: string
  phase: 'hidden' | 'panel'
  panelClassName?: string
  showHint?: boolean
  placementReady?: boolean
  turnWarning?: boolean
}

export function CurrentCard({ value, displayLabel, phase, panelClassName, showHint, placementReady, turnWarning }: CurrentCardProps) {
  return (
    <div className="control-bar__card-stack">
      <div className="current-card-wrapper">
        <CurrentCardPanel
          value={value}
          displayLabel={displayLabel}
          phase={phase}
          variant="panel"
          className={panelClassName}
        />
      </div>
      {showHint && (
        <p className="control-bar__card-hint">
          {placementReady ? '이 자리로 정했으면 배치 완료를 눌러요.' : '작은 수부터 이어지도록 빈 칸을 골라요.'}
        </p>
      )}
      {turnWarning && (
        <p className="control-bar__turn-warning" role="status">
          시간이 끝났습니다. 배치 후 배치 완료를 누르세요.
        </p>
      )}
    </div>
  )
}

interface LiveScore {
  longestRun: number
  runCount: number
  score: number
}

interface ControlBarProps {
  timeLeft: number
  canConfirm: boolean
  canReset: boolean
  onConfirm: () => void
  onReset: () => void
  currentCard: ReactNode
  cardContainerRef?: RefObject<HTMLDivElement | null>
  confirmButtonRef?: RefObject<HTMLDivElement | null>
  resetButtonRef?: RefObject<HTMLDivElement | null>
  highlightConfirm?: boolean
  liveScore?: LiveScore
}

export function ControlBar({
  timeLeft,
  canConfirm,
  canReset,
  onConfirm,
  onReset,
  currentCard,
  cardContainerRef,
  confirmButtonRef,
  resetButtonRef,
  highlightConfirm = false,
  liveScore,
}: ControlBarProps) {
  return (
    <div className="control-bar">
      <aside className="control-bar__timer-wrap">
        <HudTimerPanel timeLeft={timeLeft} totalSeconds={TURN_SECONDS} />

        {liveScore && (
          <div className="live-score-mini" aria-label="현재 점수 요약">
            <div className="live-score-mini__row">
              <span className="live-score-mini__label">최장 구간</span>
              <span className="live-score-mini__value">{liveScore.longestRun}칸</span>
            </div>
            <div className="live-score-mini__row">
              <span className="live-score-mini__label">구간 수</span>
              <span className="live-score-mini__value">{liveScore.runCount}개</span>
            </div>
            <div className="live-score-mini__row">
              <span className="live-score-mini__label">현재 점수</span>
              <span className="live-score-mini__value live-score-mini__value--score">
                {liveScore.score}점
              </span>
            </div>
          </div>
        )}
      </aside>

      <div ref={cardContainerRef} className="control-bar__card control-bar__card-wrapper">
        {currentCard}
      </div>

      <ControlActions
        canConfirm={canConfirm}
        canReset={canReset}
        onConfirm={onConfirm}
        onReset={onReset}
        confirmButtonRef={confirmButtonRef}
        resetButtonRef={resetButtonRef}
        highlightConfirm={highlightConfirm}
      />
    </div>
  )
}
