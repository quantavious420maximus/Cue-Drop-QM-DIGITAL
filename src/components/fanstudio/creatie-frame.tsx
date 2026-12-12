import { creatieSrc } from '../../lib/creatie'

/** The Creație studio (image, video and sound apps on the RunPod GPU), whole, in a frame. Fans get Spark; the team also Synapse. `tool` opens one tool. */
export function CreatieFrame({ title, team, tool, swaps }: { title: string; team: boolean; tool?: string | null; swaps?: boolean }) {
  return <iframe className="fs-creatie-frame" src={creatieSrc({ team, tool, swaps })} title={title} data-testid="fs-creatie" />
}
