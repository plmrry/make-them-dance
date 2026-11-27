const source = 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Image-E07A1EE1-yiaFtDPttRbYRd4hTTk3HWly0sz27x.jpeg'

export function TestPhoto({ onSelect }: { onSelect: (photo: string) => void }) {
  return (
    <button type="button" onClick={() => onSelect('/beach-reference.jpeg')} className="mt-5 flex w-full items-center gap-4 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4">
      <img src={source} onError={event => { event.currentTarget.src = '/beach-reference.jpeg' }} alt="Black-and-white beach portrait of a person in a straw hat" width={108} height={72} className="aspect-[3/2] w-24 rounded-md object-cover" />
      <span className="flex flex-col gap-1"><span className="text-xs uppercase tracking-widest text-muted-foreground">Test image</span><span className="font-semibold">Use beach portrait</span></span>
      <span aria-hidden="true" className="ml-auto pr-2">→</span>
    </button>
  )
}
