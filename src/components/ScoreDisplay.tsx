type ScoreDisplayProps = {
  score: number
}

export function ScoreDisplay (props: ScoreDisplayProps) {
  return <div class="score-display" aria-label={`Player score ${props.score}`}>score {props.score}</div>
}
