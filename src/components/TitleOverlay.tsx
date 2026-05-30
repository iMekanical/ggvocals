type TitleOverlayProps = {
  exiting: boolean
}

export function TitleOverlay (props: TitleOverlayProps) {
  return (
    <header class={`title-overlay${props.exiting ? ' exiting' : ''}`} aria-label="ggVocals vocal tuning">
      <div class="title-3d" data-text="ggVocals">ggVocals</div>
      <div class="subtitle-3d" data-text="vocal tuning">vocal tuning</div>
    </header>
  )
}
