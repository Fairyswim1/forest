import { useEffect, useRef, useState } from 'react'

import type { StageConfig } from '../types/stage'
import { useGameLoop } from '../hooks/useGameLoop'
import { ControlBar, CurrentCard, PlayHud } from '../components/PlayUI'
import { HudAscendingGuideBanner } from '../components/hud/HudAscendingGuideBanner'
import { PlayLiveScorePanel } from '../components/hud/PlayLiveScorePanel'
import { CardRevealFlight } from '../components/CardRevealFlight'
import { CardPanelPlacementFlight } from '../components/CardPanelPlacementFlight'
import { TrailBoard } from '../components/TrailBoard'

import { PlayDirectionHint } from '../components/board/PlayDirectionHint'
import { StageGuideModal } from '../components/StageGuideModal'
import { useOptionalPlayerProfile } from '../context/PlayerProfileContext'
import { getCharacterById } from '../data/characters'
import { getPathLayoutForTrailAsset } from '../game/pathLayouts'
import type { ResultPayload } from '../screens/ResultScreen'
import { hasSeenDirectionHint, markDirectionHintSeen } from '../utils/directionHintStorage'
import { isTutorialCompleted, markTutorialCompleted } from '../utils/tutorialStorage'
import { bgmIdForWorldTheme, playBgmTrack } from '../audio/audioManager'
import { getWorldById } from '../config/worlds'




interface PlayScreenProps {
  stage: StageConfig
  onBack: () => void
  onComplete: (payload: Omit<ResultPayload, 'isNewRecord'>) => void
  forceTutorial?: boolean
  onTutorialFinished?: () => void
}

export function PlayScreen({
  stage,
  onBack,
  onComplete,
  forceTutorial = false,
  onTutorialFinished,
}: PlayScreenProps) {


  // 플레이 중 ? 버튼으로 다시 여는 재확인 패널 (열려 있는 동안 게임 일시정지)
  const [helpOpen, setHelpOpen] = useState(false)

  const game = useGameLoop(stage, helpOpen)
  const pathLayout = getPathLayoutForTrailAsset(stage.trailAsset)
  const worldTheme = getWorldById(stage.worldId)?.theme ?? 'forest'
  const playerProfile = useOptionalPlayerProfile()?.playerProfile ?? null
  const playerCharacter = playerProfile?.characterId
    ? getCharacterById(playerProfile.characterId)
    : null
  const completedRef = useRef(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const boardAreaRef = useRef<HTMLElement>(null)

  const resetRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLDivElement>(null)

  const [tutorialActive, setTutorialActive] = useState(
    () => forceTutorial || !isTutorialCompleted(),
  )

  const [directionHintVisible, setDirectionHintVisible] = useState(false)

  useEffect(() => {
    playBgmTrack(bgmIdForWorldTheme(worldTheme))
  }, [worldTheme])

  useEffect(() => {
    if (tutorialActive || hasSeenDirectionHint()) return

    setDirectionHintVisible(true)
    const hideTimer = window.setTimeout(() => {
      setDirectionHintVisible(false)
      markDirectionHintSeen()
    }, 2800)

    return () => window.clearTimeout(hideTimer)
  }, [tutorialActive])

  useEffect(() => {
    completedRef.current = false
  }, [])

  useEffect(() => {
    if (forceTutorial) {
      setTutorialActive(true)

    }
  }, [forceTutorial])

  useEffect(() => {
    if (game.phase === 'intro') game.startGame()
  }, [game.phase, game.startGame])

  useEffect(() => {
    if (game.phase !== 'finished' || !game.gameResult || completedRef.current) return

    completedRef.current = true
    const timer = window.setTimeout(() => {
      onComplete({
        result: game.gameResult!,
        board: { ...game.displayBoard },
      })
    }, 550)

    return () => window.clearTimeout(timer)
  }, [game.phase, game.gameResult, game.displayBoard, onComplete])

  const confirmPlacement = () => {
    if (!game.canCommit) return
    game.confirmTurn()
    if (!tutorialActive) return
    markTutorialCompleted()
    setTutorialActive(false)
    onTutorialFinished?.()
  }

  const panelCardValue = game.displayCardValue
  const panelCardLabel = game.displayCardLabel
  const panelCardPhase = game.cardPhase === 'panel' ? 'panel' : 'hidden'

  const revealCardValue = game.revealCardValue
  const revealCardLabel = game.revealCardLabel
  const revealActive = game.cardPhase === 'center' && revealCardValue !== null
  const revealKey = `${game.round}-${game.currentCard?.id ?? 'none'}`

  const placementFlightValue = game.placingCardValue
  const placementFlightLabel = game.placingCardLabel
  const placementFlightTileId =
    game.cardPhase === 'placing' ? (game.pendingPlacement?.tileId ?? null) : null
  const placingCell =
    game.pendingPlacement && placementFlightTileId !== null
      ? {
          displayValue: game.pendingPlacement.card.displayValue,
          numericValue: game.pendingPlacement.card.numericValue,
        }
      : null

  const placementFlightKey = `${game.round}-${placementFlightTileId ?? 'none'}-fly`


  const tempTileId = game.currentTurnPlacement?.tileId ?? null

  const interactionsBlocked =

    game.phase === 'finished' ||
    game.cardPhase === 'placing' ||
    game.cardPhase === 'center' ||
    game.cardPhase === 'hidden'

  const canReset = game.canResetPlacement
  const canConfirm = game.canCommit

  return (
    <div className={`play-screen ${tutorialActive ? 'play-screen--tutorial' : ''}`}>
      <div
        className="play-screen__bg"
        style={{ backgroundImage: `url(${stage.backgroundAsset})` }}
        aria-hidden
      />
      <div className="play-screen__vignette" aria-hidden />

      <header className="play-screen__hud">
        <PlayHud
          stageLabel={stage.title}
          topic={stage.subtitle}
          totalRounds={stage.deckSize}
          round={game.round}
          score={game.score}
          onMenu={onBack}
          onGuide={() => setHelpOpen(true)}
        />
      </header>

      <main ref={boardAreaRef} className="play-screen__board-area">
        <div className="play-screen__board-main">
          <HudAscendingGuideBanner className="hud-ascending-banner--board" />
          <div className="play-screen__board-stage">
            <TrailBoard
              layout={pathLayout}
              board={game.displayBoard}
              selectedTileId={tempTileId}

              successTileIds={game.successTileIds}
              onSelectTile={interactionsBlocked ? () => {} : game.placeOnTile}
              disabled={interactionsBlocked}
              tutorialEmptyPulse={tutorialActive && game.cardPhase === 'panel' && tempTileId === null}
              placingTileId={placementFlightTileId}
              placingCell={placingCell}
              characterAssetUrl={playerCharacter?.assetUrl ?? null}
              characterNickname={playerProfile?.nickname ?? null}
              worldTheme={worldTheme}
            />
          </div>
        </div>

        <PlayLiveScorePanel
          longestRunLength={game.liveLongestRunLength}
          currentScore={game.score}
        />
      </main>

      <footer className="play-screen__control-bar">
        <PlayDirectionHint visible={directionHintVisible && !helpOpen} />
        <ControlBar
          timeLeft={game.timeLeft}
          canConfirm={canConfirm}
          canReset={canReset}
          onConfirm={interactionsBlocked ? () => {} : confirmPlacement}
          onReset={interactionsBlocked ? () => {} : game.resetCurrentPlacement}
          cardContainerRef={cardRef}
          confirmButtonRef={confirmRef}
          resetButtonRef={resetRef}
          highlightConfirm={tutorialActive && canConfirm}
          currentCard={
            <CurrentCard
              value={panelCardValue}
              displayLabel={panelCardLabel}
              phase={panelCardPhase}
              showHint={game.cardPhase === 'panel'}
              placementReady={canConfirm}
              turnWarning={game.turnWarning}
              panelClassName={
                tutorialActive && !canConfirm ? 'current-card-panel--tutorial-highlight' : undefined
              }
            />
          }
        />
      </footer>

      <CardRevealFlight
        value={revealCardValue}
        displayLabel={revealCardLabel}
        active={revealActive}
        targetRef={cardRef}
        boardAreaRef={boardAreaRef}
        revealKey={revealKey}
        onComplete={game.completeCardReveal}
      />

      <CardPanelPlacementFlight
        value={placementFlightValue}
        displayLabel={placementFlightLabel}
        tileId={placementFlightTileId}
        active={game.cardPhase === 'placing' && placementFlightValue !== null}
        sourceRef={cardRef}
        flightKey={placementFlightKey}
      />



      {helpOpen && (
        <StageGuideModal
          stage={stage}
          variant="inplay"
          backgroundUrl={stage.backgroundAsset}
          onConfirm={() => setHelpOpen(false)}
        />
      )}
    </div>
  )
}
