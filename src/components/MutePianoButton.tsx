type MutePianoButtonProps = {
  muted: boolean
  onToggle: () => void
}

export function MutePianoButton (props: MutePianoButtonProps) {
  return (
    <button class="mute-piano-button" onClick={props.onToggle} aria-pressed={props.muted} aria-label={props.muted ? 'Play piano guide tone' : 'Mute piano guide tone'}>
      {props.muted ? 'Play Tone' : 'Mute'}
    </button>
  )
}
