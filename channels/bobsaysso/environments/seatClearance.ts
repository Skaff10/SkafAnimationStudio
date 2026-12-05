// Guard for 2D-in-3D seating: actor cards must sit in front of every opaque seat face,
// otherwise the sofa depth-occludes the painted legs and the cast reads as standing.

export interface SeatFrontFace {
  readonly z: number;
  readonly label: string;
}

export interface ActorSeatClearanceInput {
  readonly actorZ: number;
  readonly frontFaces: readonly SeatFrontFace[];
  readonly minClearanceM?: number;
}

export function assertActorClearOfSeat({
  actorZ,
  frontFaces,
  minClearanceM = 0.04,
}: ActorSeatClearanceInput): void {
  for (const face of frontFaces) {
    const clearance = actorZ - face.z;
    if (!Number.isFinite(face.z) || clearance < minClearanceM) {
      throw new Error(
        `[seat-clearance] ${face.label} at z=${face.z} is too close to actor card z=${actorZ} ` +
          `(clearance ${clearance.toFixed(3)}m, required >= ${minClearanceM}m). ` +
          `Move the face back (more negative z) or the actor card forward.`
      );
    }
  }
}
