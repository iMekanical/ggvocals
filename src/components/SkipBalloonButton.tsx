type SkipBalloonButtonProps = {
  onSkip: () => void
}

export function SkipBalloonButton (props: SkipBalloonButtonProps) {
  return (
    <button class="skip-balloon-button" onClick={props.onSkip} aria-label="Skip balloon note">
      🎈 next
    </button>
  )
}
