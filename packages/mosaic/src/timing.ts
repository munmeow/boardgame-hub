// Shared scoring and draft timing for local and authoritative online play.
export const MOSAIC_TIMING={draft:1550,arrival:1350,stagger:130,scoringLead:950,prepare:1450,tile:1550,floor:1750,bonus:1900,finish:2300} as const;
export function scoreStepMs(kind:string){return kind==="tile"?MOSAIC_TIMING.tile:kind==="floor"?MOSAIC_TIMING.floor:MOSAIC_TIMING.bonus}
