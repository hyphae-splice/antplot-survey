// Content: symbol glyphs, the atlas, curator's picks and the paper's figure integers.
const R4=(el)=>[0,90,180,270].map(a=>el.replace('ROT',`rotate(${a} 50 50)`)).join('');
const GLYPH={
 ringcross:`<rect x="43" y="6" width="14" height="88" fill="currentColor"/><rect x="10" y="32" width="80" height="14" fill="currentColor"/><circle cx="50" cy="39" r="21" fill="none" stroke="currentColor" stroke-width="7"/>`,
 suncross:`<circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="8"/><path d="M50 12V88M12 50H88" stroke="currentColor" stroke-width="8"/>`,
 brigid:`<rect x="38" y="38" width="24" height="24" fill="none" stroke="currentColor" stroke-width="5"/>`+R4(`<rect x="50" y="6" width="10" height="34" fill="currentColor" transform="ROT"/>`),
 lauburu:R4(`<path transform="ROT" d="M50 50A12 12 0 0 1 50 26A12 12 0 0 0 50 2A24 24 0 0 1 50 50Z" fill="currentColor"/>`),
 chakana:`<path fill="currentColor" fill-rule="evenodd" d="M38 8H62V24H76V38H92V62H76V76H62V92H38V76H24V62H8V38H24V24H38Z M50 40A10 10 0 1 0 50.01 40Z"/>`,
 pattee:R4(`<path transform="ROT" d="M45 50L32 8Q50 14 68 8L55 50Z" fill="currentColor"/>`),
 solomon:`<rect x="10" y="36" width="80" height="28" rx="14" fill="none" stroke="currentColor" stroke-width="7"/><rect x="36" y="10" width="28" height="80" rx="14" fill="none" stroke="currentColor" stroke-width="7"/>`,
 endless:`<g transform="rotate(45 50 50)" fill="none" stroke="currentColor" stroke-width="5"><rect x="28" y="28" width="44" height="44"/><path d="M28 43H72M28 57H72M43 28V72M57 28V72"/><circle cx="28" cy="28" r="7"/><circle cx="72" cy="72" r="7"/><circle cx="28" cy="72" r="7"/><circle cx="72" cy="28" r="7"/></g>`,
 pictish:`<g fill="none" stroke="currentColor" stroke-width="5"><circle cx="27" cy="50" r="17"/><circle cx="73" cy="50" r="17"/><path d="M44 44H56M44 56H56"/></g><path d="M10 82H36L64 18H90" fill="none" stroke="currentColor" stroke-width="6"/><path d="M90 18l-9-5v10z M10 82l9 5v-10z" fill="currentColor"/>`,
 meander:`<path fill="none" stroke="currentColor" stroke-width="6" d="M4 76V28H40V64H22V46H30 M40 76H52V28H88V64H70V46H78 M88 76H96"/>`,
 labyrinth:`<g fill="none" stroke="currentColor" stroke-width="5"><path d="M44 90A40 40 0 1 1 56 90"/><path d="M44 78A28 28 0 1 1 56 78"/><path d="M44 66A16 16 0 1 1 56 66"/><path d="M50 22V50"/></g>`,
 star8:`<g fill="none" stroke="currentColor" stroke-width="6"><rect x="22" y="22" width="56" height="56"/><rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="10"/></g>`};
const ATLAS=[
 ['ringcross','Ringed (Celtic) cross','Ireland and Britain · early medieval','A cross with a ring about its crossing. Carved into the stone high crosses of Ireland and Britain, most made between the 8th and 10th centuries; the ring may echo struts on wooden crosses, or a halo.','ringcross','Agate likens 1/18439, a pierced disc, to one.',[18439,18583,9199]],
 ['suncross','Sun cross','Bronze Age Europe · c. 1800–500 BCE','A cross inside a circle, cut into Scandinavian bedrock beside ships and cup marks and read as a sun or chariot wheel. Some groups have since adopted it as a hate symbol.','wheel','Pierced-wheel plates carry the same quartered disc.',[88799,2903,64927]],
 ['brigid','St Brigid’s cross','Ireland · woven each 1 February','Plaited from rushes on St Brigid’s Eve and hung to guard the house. Its arms sit off-centre, giving the look of a wheel in motion.','pinwheel','Fig. 21 of the paper is a set of these.',[44423,5519,33721]],
 ['lauburu','Lauburu','Basque Country · common from the late 1500s','“Four heads”: a hooked cross with comma-shaped ends, carved on chests and gravestones and now a sign of Basque identity.','pinwheel','Twisted 4-fold plates swirl the same way.',[28399,12503,42049]],
 ['chakana','Chakana','The Andes · c. 4,000 years to the Inca','A stepped, equal-armed cross, often with a central hole or eye, found from early temples through Tiwanaku stonework, Wari textiles and Inca tunics.','cross','Mirror-true crosses with stepped edges.',[69599,138449,84769]],
 ['pattee','Cross pattée','Crusader orders and heraldry · from the 1100s','Arms narrow at the centre and flare toward the ends; used by crusading orders and on crowns and later military insignia.','cross','Look for crosses whose arm tips widen.',[4943,138449,111487]],
 ['solomon','Solomon’s knot','Roman mosaics · 1st–6th centuries and after','Two closed loops interlaced at right angles. A late Roman mosaic of one, read as protection from the evil eye, was uncovered at Smyrna (İzmir) in 2026.','knot','Two-fold knots and interlaced rings.',[31403,7135,15771]],
 ['endless','Endless knot','Indus Valley to Tibet · from c. 2500 BCE','A woven lattice with no start or end, one of the Eight Auspicious Signs of Buddhism, Hinduism and Jainism.','wheel','A disc of holes in a lattice reads the same way.',[18439,32359,47383]],
 ['pictish','Double disc and Z-rod','Pictish Scotland · c. 6th–7th centuries','Two linked discs crossed by a reversed Z-shaped rod; among the commonest Pictish symbols, and its meaning is lost.','knot','2-fold plates pair two lobes about a centre.',[20999,67879,70343]],
 ['meander','Meander (Greek key)','Prehistoric Europe, Greece, Shang China','A continuous line folded into a repeating band; also the “thunder pattern” of Chinese bronzes.','frieze','Line antplots step and repeat in exactly this way.',[2783,39893,44345]],
 ['labyrinth','Cretan labyrinth','Pylos tablet c. 1200 BCE; Knossos coins','A single path folding through seven circuits to the centre, scratched on a clay tablet at Pylos and struck on coins of Knossos.','ring','Ring plates enclose an empty court.',[4297,39977,3023]],
 ['star8','Eight-pointed star','Mesopotamia to the Islamic world','The star of Inanna/Ishtar; as two overlapping squares it is the Rub el Hizb. A square grid cannot hold eight-fold turning, only four.','star','Rosettes come closest.',[3841,65617,100721]]];
const PICKS=[[69599,'A clean Greek-cross outline, hollow as a stencil'],[2207,'Square frame with knotted corners, bold pixels'],[100721,'Four-point star ring, crisp black edging'],[19759,'Saltire of thin, frond-like arms'],[33721,'Four-leaf blossom, petals twisting one way'],[12503,'Spiked star in heavy black outline'],[28399,'Bold pinwheel star, like a shuriken stamp'],[3023,'Lozenge frame, an open diamond'],[64927,'Thick millstone with a round eye'],[112903,'Wreath carrying four rosettes'],[24551,'Granite garland, dense and round'],[111487,'Maltese-like star in fine line'],[32359,'Pierced square tile, like a quilt block'],[47383,'Chunky ring with a maze inside']];
const GROUPS=[
 ['Line antplots','Fig. 12',[13,113,2783,39893,44345]],['Overwriting lines','Figs. 13–14',[84097,16291]],
 ['Loop antplots','Fig. 16',[8153,1151,2087,2903,166951,88799,3841,2791,65617]],
 ['Symmetry of order 2','Fig. 17',[31403,668477,19521,7135,15771,20999,68045,67879,70343]],
 ['Square antplots','Fig. 18',[3119,4297,4751,7039,39977,46399]],['Crosses','Fig. 19',[4943,5807,42049,18583]],
 ['Stone crosses','Fig. 20',[138449,8263,6911,84769,18439,42113]],['St Brigid’s crosses','Fig. 21',[44423,9199,180943,5519]]];
export {GLYPH,ATLAS,PICKS,GROUPS};
