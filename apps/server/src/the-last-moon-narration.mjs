// Length of bundled MP3 recordings, rounded up with 250 ms of transition margin.
export const voiceLengths = {
  "batdaudem1": 12450,
  "batdaudem2": 15898,
  "batdaudem3": 15715,
  "batdaudem4": 16133,
  "batdaudem5": 15976,
  "hoikindingu": 2131,
  "hoikinthucday": 5815,
  "kegayroidingu": 2314,
  "kegayroithucday": 8113,
  "kematngudingu": 2340,
  "kematnguthucday": 7800,
  "kephanboidingu": 2393,
  "kephanboithucday": 7016,
  "kesayruoudingu": 2497,
  "kesayruouthucday": 8531,
  "ketromdingu": 2105,
  "ketromthucday": 8035,
  "ketthucdem1": 21384,
  "ketthucdem2": 18432,
  "ketthucdem3": 20339,
  "ketthucdem4": 20156,
  "ketthucdem5": 22846,
  "masoidingu": 3646,
  "masoithucday": 8688,
  "tientridingu": 2288,
  "tientrithucday": 7277
};
export const roleVoice = {
  "werewolf": "masoi",
  "minion": "kephanboi",
  "mason": "hoikin",
  "seer": "tientri",
  "robber": "ketrom",
  "troublemaker": "kegayroi",
  "drunk": "kesayruou",
  "insomniac": "kematngu"
};
export const actionMs = 15000;
export function nightCue(stage,role,variant){
 const clip=stage==='intro'?'batdaudem'+variant:stage==='dawn'?'ketthucdem'+variant:stage==='wake'?roleVoice[role]+'thucday':stage==='sleep'?roleVoice[role]+'dingu':null;
 return {stage,clip,durationMs:clip?voiceLengths[clip]:actionMs};
}
