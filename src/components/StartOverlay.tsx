type StartOverlayProps = {
  active: boolean
  error?: string
  onStart: () => void
}

export function StartOverlay (props: StartOverlayProps) {
  return (
    <div class={`start-overlay${props.active ? ' hidden' : ''}`}>
      <button class="start-button" onClick={props.onStart}>Start microphone</button>
      <p>{props.error || 'Tap once to begin vocal tuning.'}</p>
    </div>
  )
}
