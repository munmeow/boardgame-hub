# The Last Moon — Card artwork v1
Approved direction: Minimalist Silhouette. Implementation follows engine gate in new-game-playbook.md.
## Layout
2:3, radius 12px, thin team border, top night order and team marker, central silhouette, bottom localized role name. No ability text on face; separate detail panel. Inter inherited; SVG contains illustration only. All back faces identical: gold crescent on navy, no role-dependent DOM or asset request for hidden cards.
## Palette
Background #10141F; card #1B2331; village #B4C9DB; wolf #E28B8B; neutral #BCA2D9; back #C5A46D. Team text/shape supplements color. No texture, gradients or complex shadows.
## Artwork briefs
| Role ID | Distinct silhouette |
|---|---|
| werewolf | Angular wolf head, pointed ears, long muzzle |
| minion | Hooded human, narrow mask |
| mason | Apron, mallet and masonry block |
| seer | Hooded figure holding an eye-shaped crystal |
| robber | Masked figure with small coin pouch |
| troublemaker | Jester cap, crossed exchange arrows |
| drunk | Tilted figure holding a tankard |
| insomniac | Open-eyed figure beneath crescent |
| hunter | Archer with bow |
| tanner | Leatherworker with hide and scraping tool, neutral expression |
| villager | Plain tunic and simple cottage silhouette |
| back | Symmetric diamond frame and crescent |
## Delivery
Original SVG paths, shared viewBox, 2–3 flat colors, no embedded fonts, scripts, external links or commercial artwork. Store under scoped game assets when online UI is implemented. Repeated roles reuse same illustration. Record authorship/provenance at creation. No artwork files delivered yet.
## Acceptance
Recognizable at small mobile size; role and team accessible in VI/EN; WCAG AA text contrast; identical hidden backs; no secret role asset prefetch or markup; keyboard-accessible detail panel; 390/1440 viewport checks; reduced motion. No global CSS or existing game changes.
