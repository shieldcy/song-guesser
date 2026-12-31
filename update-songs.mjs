// Rebuilds songs.js from Apple's public iTunes lookup. Run: node update-songs.mjs
// New release? Add the album to `albums` (name, id) or the track id to `singles`.
// When a song is on several albums, the first one listed wins.
// Song ids are saved in players' history, so don't change how they are made.
import { readFileSync, writeFileSync } from 'node:fs';

const greekSound = new Function(`${readFileSync(new URL('greek.js', import.meta.url), 'utf8')}; return greekSound;`)();

const NON_ALBUM = 'Non-album songs';
const ARTISTS = [
  {
    id: 'twenty-one-pilots', name: 'twenty one pilots', cover: 'Blurryface',
    albums: [['Twenty One Pilots', 1784341970], ['Vessel', 585128397], ['Blurryface', 974485462], ['Trench', 1422828208],
      ['Scaled And Icy', 1561836997], ['Clancy', 1733370881], ['Breach', 1827507396]],
    singles: [1624127964, 1152679212, 1507187886, 1543103936, 6763663964, 1876977596],
    // Kitchen Sink, Can't Help Falling In Love, Forest, Glowing Eyes, Lovely: not sold in the US store.
    abroad: { gb: [669698218, 675288996, 651405974, 669698217], jp: [895278175] },
  },
  {
    id: 'imagine-dragons', name: 'Imagine Dragons', cover: 'Evolve',
    albums: [['Night Visions', 1440855747], ['Smoke + Mirrors', 1440831203], ['Evolve', 1411625594], ['Origins', 1437948883],
      ['Mercury - Acts 1 & 2', 1617908569], ['LOOM', 1741841621], ['Reflections', 1791818110]],
    singles: [1589340880, 1589340967, 1589340974, 1589340978, 1589340980, 1589340981, 1589343187, 1589343192, 1589343199, 1589343204,
      1589343113, 1589343117, 1589343119, 1589343120, 1589343125, 1440819938, 1440820154, 1641822506, 1641822980, 1641822989, 1444872139,
      1445017361, 1068518729, 1125270047, 1445284787, 1396826754, 1704113653, 1769222793, 1789865862, 6842801178],
  },
  {
    id: 'taylor-swift', name: 'Taylor Swift', cover: 'Lover',
    albums: [['Taylor Swift', 1440913923], ["Fearless (Taylor's Version)", 1552791073], ["Speak Now (Taylor's Version)", 1690873457],
      ["Red (Taylor's Version)", 1589139584], ["1989 (Taylor's Version)", 1713845538], ['reputation', 1440933849], ['Lover', 1468058165],
      ['folklore', 1528112358], ['evermore', 1547315522], ['Midnights', 1689131527], ['The Tortured Poets Department', 1742057774],
      ['The Life of a Showgirl', 6814997249]],
    singles: [1440933117, 1440933128, 1440933315, 1440933319, 1440933329, 1440933335, 1440633184, 1440935930, 1445003702, 519566890,
      1443109059, 1676966710, 1676967228, 1440880860, 1490614800, 1490369895, 1496696600, 1580595320, 1608894952, 1631018071,
      1676967259, 1718576584, 1660283622, 1775581048, 6775527443],
  },
  {
    id: 'nothing-but-thieves', name: 'Nothing But Thieves', cover: 'Broken Machine',
    albums: [['Nothing But Thieves', 1016210775], ['Broken Machine', 1226033753], ['What Did You Think When You Made Me This Way?', 1433956952],
      ['Moral Panic', 1589232674], ['Dead Club City', 1756529916], ['Stray Dogs', 6772182868]],
    singles: [971825182, 1054127917, 1054126863, 1365566232, 1365565957, 1702758676],
    abroad: { jp: [1046437604] },
  },
  {
    id: 'coldplay', name: 'Coldplay', cover: 'A Head Full of Dreams',
    albums: [['Parachutes', 1122782080], ['A Rush of Blood to the Head', 1122775993], ['X&Y', 1123076757],
      ['Viva la Vida', 1122778377], ['Mylo Xyloto', 726372830], ['Ghost Stories', 829909653], ['A Head Full of Dreams', 1053933969],
      ['Kaleidoscope', 1248904974], ['Everyday Life', 1484143590], ['Music of the Spheres', 1576349937], ['Moon Music', 1770789137]],
    singles: [19917210, 19917214, 19917216, 697044082, 697044448, 695721403, 695721434, 699789661, 699789664, 885571967, 696805675,
      695500503, 695500505, 726126644, 700051073, 726148134, 693486589, 693488545, 697651321, 697651323, 1778492351, 699701749,
      693526009, 699704139, 1445315863, 1727765811, 892542298, 892542299, 1207120448, 1543976503, 1803662798],
  },
  {
    id: 'bts', name: 'BTS', cover: 'Map of the Soul: 7',
    albums: [['2 Cool 4 Skool', 1596528414], ['O!RUL8,2?', 1596529508], ['Skool Luv Affair', 1596533234], ['Dark & Wild', 1597016856],
      ['Wake Up', 948185423], ['The Most Beautiful Moment in Life, Pt. 1', 1596533063], ['The Most Beautiful Moment in Life, Pt. 2', 1597019562],
      ['Young Forever', 1598661880], ['Youth', 1147102999], ['Wings', 1596532477], ['You Never Walk Alone', 1596528839],
      ["Love Yourself: Her", 1596529064], ['Face Yourself', 1361622149], ["Love Yourself: Tear", 1598660934], ["Love Yourself: Answer", 1598730614],
      ['Map of the Soul: Persona', 1599171924], ['Map of the Soul: 7', 1599362484], ['Map of the Soul: 7 - The Journey', 1517969553],
      ['BE', 1596532185], ['BTS, The Best', 1570209078], ['Proof', 1627573936], ['Arirang', 1868481904]],
    singles: [1569282666, 1720121887, 1694730685, 1694730699, 1694730950, 1694730954, 1853276553, 1532817060, 1598661406, 1635463273,
      1655441868, 1687099530, 1690421575, 6777857413],
  },
];

// Artists taken as a whole from the store: their songs in the store's own order, most played first. For the Greek ones,
// who have no playlist of their own, the first ones in that order count as popular. `written` is the name lyrics are filed under.
const STORE = [
  { id: 'the-beatles', name: 'The Beatles', from: 136975 },
  { id: 'johnny-cash', name: 'Johnny Cash', from: 70936 },
  { id: 'bruno-mars', name: 'Bruno Mars', from: 278873078 },
  { id: 'u2', name: 'U2', from: 78500 },
  { id: 'snow-patrol', name: 'Snow Patrol', from: 5327254 },
  { id: 'lp', name: 'LP', from: 516169807 },
  { id: 'eric-clapton', name: 'Eric Clapton', from: 123853 },
  { id: 'alkinoos-ioannidis', name: 'Αλκίνοος Ιωαννίδης', from: 31365086, greek: 1 },
  { id: 'vasilis-papakonstantinou', name: 'Βασίλης Παπακωνσταντίνου', from: 63690102, greek: 1 },
  { id: 'christos-thivaios', name: 'Χρήστος Θηβαίος', from: 106100891, greek: 1 },
  { id: 'miltos-pashalidis', name: 'Μίλτος Πασχαλίδης', from: 363412295, greek: 1 },
  { id: 'giannis-kotsiras', name: 'Γιάννης Κότσιρας', from: 39697254, greek: 1 },
  { id: 'eleonora-zouganeli', name: 'Ελεωνόρα Ζουγανέλη', from: 155911920, greek: 1 },
  { id: 'lavrentis-machairitsas', name: 'Λαυρέντης Μαχαιρίτσας', from: 78709707, greek: 1 },
  { id: 'natassa-bofiliou', name: 'Νατάσσα Μποφίλιου', from: 369652636, greek: 1 },
  { id: 'sokratis-malamas', name: 'Σωκράτης Μάλαμας', from: 102654478, cover: '13.000 Meres', greek: 1 },
  { id: 'dimitris-mitropanos', name: 'Δημήτρης Μητροπάνος', from: 130038065, greek: 1 },
  { id: 'notis-sfakianakis', name: 'Νότης Σφακιανάκης', from: 26393935, greek: 1 },
  { id: 'paschalis-terzis', name: 'Πασχάλης Τερζής', from: 18794922, cover: 'Sta Ipogia', greek: 1 },
  // Only their well-known songs, by track id. `since`: earlier years in the store are wrong.
  { id: 'stavento', name: 'Stavento', from: 99312685, greek: 1,
    known: [1569601300, 1778053863, 1442831924, 1442296943, 1442297039, 1626461996, 1812850086, 1442297029, 1355772259, 713683883, 1442297048, 1684464067, 969302763, 1520363023, 1442296958, 1442296953, 1444885430, 1013138762, 1741347791, 1442226323, 1013138210, 1487480037, 1442831943, 1442297026, 1442297036, 1554317502, 1580796790, 1442297398, 1442297274, 1442297266] },
  { id: 'natasa-theodoridou', name: 'Νατάσα Θεοδωρίδου', from: 26388376, greek: 1, since: 1997,
    known: [308187753, 254405857, 308187448, 406187332, 254405818, 308187888, 308187876, 308187585, 308187839, 308187829, 308187539, 268967815, 308187915, 308187599, 406187330, 308187946, 1470241635, 308187901, 308187949, 308187827, 254406301, 268967882, 308187970, 1649307038, 1683519565, 268424680, 308187947, 1607669931, 1444595309, 1606587830] },
  { id: 'pantelis-pantelidis', name: 'Παντελής Παντελίδης', from: 595731909, cover: 'Alkoolikes I Nihtes', greek: 1,
    known: [716261841, 1446446439, 715829591, 1386133617, 1443366223, 1446446440, 1443657600, 1446446667, 749715664, 1443366082, 1442224383, 1446446660, 1442225299, 1446446663, 1442224749, 1444029611, 1446446655, 1443365857, 1442225039, 1442225050, 1443366238, 1443366100, 1443657949, 1442225275, 1442224893, 1444029638, 1442224880, 1443657962, 1444029185, 1443366229, 1444029168] },
  { id: 'giorgos-mazonakis', name: 'Γιώργος Μαζωνάκης', from: 56904265, greek: 1,
    known: [1458712778, 1380171965, 1438885068, 1458712605, 1458712615, 1842557280, 1458712781, 1628086271, 1458712771, 1607658723, 1690754666, 1607658720, 1880788216, 1607658722, 1607673581, 1607673478, 1607666742, 1458712784, 1607673477, 1842433660, 1842509036, 1607673582, 1660541336, 1607666750, 1607666741, 1607662263, 1842433661, 1607662265, 1842508785, 1842508829, 1842558472, 1607658715, 1607664424] },
  { id: 'nikos-makropoulos', name: 'Νίκος Μακρόπουλος', from: 56905617, greek: 1,
    known: [630314021, 252117678, 1436735806, 1600758656, 252117795, 1380815030, 252117558, 1482906634, 1189933718, 252119014, 1189551861, 587454356, 665056013, 1467018656, 1189561957, 1842575286, 1848935550, 252118803, 1189199320, 252119089, 1743687354, 1189570424, 1648148076, 252118366, 1189570450, 1189199239, 1505996573, 1563749083, 1380814132, 252119158, 1790717693, 1790717697] },
  { id: 'sakis-rouvas', name: 'Σάκης Ρουβάς', from: 18334485, greek: 1,
    known: [720227189, 1467764077, 713945282, 1325113512, 723977592, 713945357, 1567600361, 723977595, 715693360, 724799226, 713945280, 724063668, 716035553, 713945284, 1442972320, 331488301, 1443308728, 1397824809, 1442906751, 724799233, 715581660, 1443308732, 723977625, 1549208919, 715854472, 720227135, 1499123684, 1567600365, 720227116, 1508282476, 1567600366, 1443308727, 1842484459, 1842521150] },
  { id: 'konstantinos-argiros', name: 'Κωνσταντίνος Αργυρός', from: 284355490, greek: 1,
    known: [1751677904, 1892489946, 284355496, 284355497, 6852796049, 1842527639, 284355512, 969302780, 1842527651, 284355511, 1892489952, 1607664169, 1842508298, 1842481331, 1842474342, 1842527647, 1842527369, 1892490444, 1842527371, 1842527368, 1842508299, 1842474525, 6852871895, 6773520298, 6852781550, 1842530540, 6852796306, 6852796255, 6852872146, 1842559642, 6852871677, 6852796292, 6852796232, 6852796405, 6791296117] },
  { id: 'despina-vandi', name: 'Δέσποινα Βανδή', from: 15149102, greek: 1,
    known: [714024944, 1606586036, 724069905, 1606594576, 724069879, 724069816, 714025037, 1606586115, 1442325770, 1607663253, 1443280725, 1606586040, 1606586033, 1443079520, 1606596839, 1607659762, 1868954422, 1606586030, 1479722141, 1606586042, 1444430480, 1606586107, 713418832, 1442325584, 1607659755, 724069898, 713418819, 724069866, 724070175, 724070132, 1606586044, 1606586032, 1479720678, 713418843, 1606594577] },
  { id: 'anna-vissi', name: 'Άννα Βίσση', from: 15078078, greek: 1,
    known: [299621765, 261203598, 299621816, 299621735, 533809529, 259210241, 268452389, 489238480, 331486926, 261203543, 268434125, 339411576, 259209726, 268434320, 287012584, 331504302, 268452820, 268434129, 261203681, 261203618, 298574876, 331504325, 268452258, 331488239, 278147149, 268433998, 331504046, 261203229, 331504028, 268452619, 259210852, 331488125, 380648623, 380648627, 859243976, 259210787] },
  { id: 'nikos-oikonomopoulos', name: 'Νίκος Οικονομόπουλος', from: 1418549697, cover: 'Isitirio Ena', greek: 1,
    known: [1467199939, 1714622056, 1437114148, 1481492739, 1450174596, 1778170251, 1401347135, 1629401174, 1653405186, 1408999814, 714305751, 1611557849, 1408999397, 1747923440, 1684548772, 1442210180, 1606587891, 1443342743, 1606593516, 714305747, 1853009348, 1811849413, 1606588636, 1853009570, 1443342871, 714306935, 714305829, 1443886400, 1442209989, 1442255981, 714305767, 714305773] },
  { id: 'michalis-hatzigiannis', name: 'Μιχάλης Χατζηγιάννης', from: 68150858, greek: 1,
    known: [1842412273, 1606588154, 1716583143, 1606588785, 1700697777, 1668871986, 1606588123, 1842471512, 1842411662, 1842474586, 1842575059, 1842471517, 1842413056, 1842413044, 1842413043, 1842533367, 1842412261, 1842411447, 1842575044, 1842412281, 1608333871, 1842412806, 1842506469, 1842471763, 1842411444, 1842412278, 1842574479, 1842413046, 1842412264, 1842411661, 1842603531, 1842575065, 1842412648, 1842412265] },
  { id: 'nikos-xilouris', name: 'Νίκος Ξυλούρης', from: 66323455, greek: 1,
    known: [1536595849, 1437594184, 1536596981, 713970829, 1536596463, 1536595837, 1438010230, 1536596656, 713688406, 713688444, 1437594188, 1536597277, 1437595280, 1437595283, 713970735, 1536596661, 1415810071, 1415809425, 713688447, 713688408, 1536597000, 1536595841, 1536596254, 1415810845, 1415809643, 1536596654, 1536595836, 1415810062, 1366213196, 1438010393, 1415810852, 1443086052, 1415770648] },
];
const POPULAR_GREEK = 35;

// Public Apple Music playlists, read again on every run.
const pl = (slug, id, store = 'us') => `https://music.apple.com/${store}/playlist/${slug}/${id}`;
const PLAYLISTS = [
  { id: 'alternative-rock', name: 'Alternative Rock', url: pl('alternative-rock', 'pl.u-RRbV08NFmyxG2p1', 'cy') },
  { id: 'alternative-best', name: 'Best of Alternative', from: 1990, to: 2019, url: [
    pl('90s-alternative-essentials', 'pl.ea843ef3098747f9815a77adf164e1fc'), pl('2000s-alternative-essentials', 'pl.7f3a307b0f2e49b1b521b4d4d5c21c7c'),
    pl('2010s-alternative-essentials', 'pl.4334377900f740a89dd4c75ce5a1ccfb')] },
  { id: 'indie-rock', name: 'Indie Rock', url: [
    pl('2000s-indie-essentials', 'pl.712bc32918604afcab5e51725346a9f6'), pl('2010s-indie-essentials', 'pl.20a9e31e756d4752a9a022f94c222247')] },
  { id: 'pop-hits', name: 'Pop 2010–2026', from: 2009, to: 2026, url: [
    pl('pop-hits-2010', 'pl.e5afef10eb2544d0a38880fd8e2c9a27'),
    pl('pop-hits-2011', 'pl.7f45bcbffa01421380be1310f07c3c7b'),
    pl('pop-hits-2012', 'pl.10e7f846afbe4b1693ec0bda14d0b8d1'),
    pl('pop-hits-2013', 'pl.f5818adc7feb44f187f7e40d3dc951d7'),
    pl('pop-hits-2014', 'pl.80f94faf79f745b1b89f4d3e53593063'),
    pl('pop-hits-2015', 'pl.0492d7a40c224b5285f5770c428f0ccb'),
    pl('pop-hits-2016', 'pl.357b574ea7fb49238b244a3fa414cab5'),
    pl('pop-hits-2017', 'pl.625dcf2fe42b4e8694c960b0ef3164f6'),
    pl('pop-hits-2018', 'pl.c4113b547d3d45db82bc20f12ae8dedd'),
    pl('pop-hits-2019', 'pl.abe46acb6af0457caac2ad9101fe1dac'),
    pl('pop-hits-2020', 'pl.adc231109c184fc691d8b78bf28217de'),
    pl('a-list-pop-2021', 'pl.e75f40f924d04e68a45a1bced5e5c1c1'),
    pl('pop-hits-2022', 'pl.8668bb7c2fdb4ee99de8704fc48123ac'),
    pl('pop-hits-2023', 'pl.3c1f219366a14ebca81696572966c661'),
    pl('pop-hits-2024', 'pl.f2ced88c99434a1785a2e343c7e116da'),
    pl('pop-hits-2025', 'pl.d249d80b72bd41a581023d57e94073b6'),
    pl('pop-hits-2026', 'pl.12e10bebb59c46408ecfd12c4d6f6839'),
    pl('a-list-pop', 'pl.5ee8333dbe944d9f9151e97d92d1ead9')] },
  { id: 'mainstream-hits', name: 'Mainstream Hits', url: [
    pl('10-years-of-apple-music-top-songs', 'pl.c125e4b2998a4015abbe6b9ae90d5479'), pl('todays-hits-2020', 'pl.f3024d8de1a542b0b8e581a5593f5e02'),
    pl('todays-hits-2021', 'pl.996f9aac71024223853d13b11dd340a2'), pl('todays-hits-2023', 'pl.d72c7dd39fb24c2eb44d9ac6c5282e7b'),
    pl('todays-hits-best-of-2024', 'pl.a7e15641f20542418b0fb4a6057d165a'), pl('todays-hits-best-of-2025', 'pl.21e8899aaaeb455397c3d9a6faf18908'),
    pl('todays-hits-best-of-2026', 'pl.27f88e5d6448461cae924a4a8d08ac52')] },
  { id: 'viral-hits', name: 'Viral Hits', url: [
    pl('viral-hits', 'pl.3de89e62aa3340038e08fa325c3f3f01'), pl('viral-hits-best-of-2026', 'pl.1b63081ce8674dd681aaafacef04876c'),
    pl('viral-hits-best-of-2025', 'pl.3df6899ee4914726b0b4e4d98a95e59e'), pl('viral-hits-best-of-2024', 'pl.ccddf71f36494dfa9ad643737d1a6e15'),
    pl('viral-throwbacks', 'pl.93458c1f57cf4d349e656d164cdd5e23')] },
  { id: 'todays-hits', name: "Today's Hits", url: pl('todays-hits', 'pl.f4d106fed2bd41149aaacabb233eb5eb') },
  { id: 'rock-classics', name: 'Rock Classics', url: pl('rock-classics', 'pl.ae12fec18a8b471788ee5956ac67b95a') },
  { id: 'dance-hits', name: 'Dance Hits', url: pl('100-most-streamed-dance-songs', 'pl.1280c1b3e3494387b563cdfdeba53b4c') },
  { id: 'movie-hits', name: 'Movie Hits', url: pl('movie-hits-essentials', 'pl.244c649d1443463c96da02b6726b04ae') },
  { id: 'k-pop-hits', name: 'K-Pop Hits', url: pl('k-pop-essentials', 'pl.6a3c854a49a542739e5d57291b27e122') },
  { id: 'indie-anthems', name: 'Indie Anthems', url: pl('indie-anthems', 'pl.f33b77ef120e4cfdac94327b7a8dbec1') },
  { id: 'latin-hits', name: 'Latin Hits', url: pl('dale-play', 'pl.4b364b8b182f4115acbf6deb83bd5222') },
  // These only feed the decades, the years, the genres and Mixed. `from` and `to` are the years to expect.
  { id: 'hits-70s', hidden: true, from: 1970, to: 1979, url: pl('70s-hits-essentials', 'pl.1745c21b5f084936ad637b4cd5cbd99a') },
  { id: 'hits-80s', hidden: true, from: 1980, to: 1989, url: pl('80s-hits-essentials', 'pl.af4d982795c6472ea48579eb147cd726') },
  { id: 'hits-90s', hidden: true, from: 1990, to: 1999, url: pl('90s-hits-essentials', 'pl.0d70b7c9be8e4e0b95ebbf5578aaf7a2') },
  { id: 'hits-2000s', hidden: true, from: 2000, to: 2009, url: pl('2000s-hits-essentials', 'pl.e50ccee7318043eaaf8e8e28a2a55114') },
  { id: 'hits-2010s', hidden: true, from: 2010, to: 2019, url: pl('2010s-hits-essentials', 'pl.6b1b5dfda067443481265436811002f1') },
];
// Marks each artist's popular songs.
const POPULAR = {
  'the-beatles': pl('the-beatles-essentials', 'pl.59619449a71f44dc99c4dabd6c442d41'),
  'johnny-cash': pl('johnny-cash-essentials', 'pl.feef488ceb2b48f0af919cb374612ee4'),
  'bruno-mars': pl('bruno-mars-essentials', 'pl.d6b08f229d4f4f9da58b64fe646061af'),
  'u2': pl('u2-essentials', 'pl.da23b6fc30c94ef0b2bea14d869abbc5'),
  'snow-patrol': pl('snow-patrol-essentials', 'pl.e3a2eb6a791d453691015dd933e1a1d4'),
  'lp': pl('lp-essentials', 'pl.661ff2e3fb52478e90e8f242abfd62da'),
  'eric-clapton': pl('eric-clapton-essentials', 'pl.aa1568157ae64c7380412e75bcc61761'),
  'twenty-one-pilots': pl('twenty-one-pilots-essentials', 'pl.a3c85fff29e64685b5ab0ab1646b7bd6'),
  'bts': pl('bts-essentials', 'pl.e5a782b2b5424d1bbd6b5b9ac04d09a0'),
  'taylor-swift': pl('taylor-swift-essentials', 'pl.3950454ced8c45a3b0cc693c2a7db97b'),
  'coldplay': pl('coldplay-essentials', 'pl.0b42b4ce31584d949e6a0603f3777e6e'),
  'imagine-dragons': pl('imagine-dragons-essentials', 'pl.8961ea5622064d4dadd6fa3cadf1c89d'),
  'nothing-but-thieves': pl('nothing-but-thieves-essentials', 'pl.00f6abefd27845d9921909c7f7a18d96'),
};
// Apple dates these by a reissue.
const YEARS = {
  'alternative-rock/band-of-horses-the-funeral': 2006, 'song/creedence-clearwater-revival-have-you-ever-seen-the-rain': 1971,
  'song/donna-summer-hot-stuff': 1979, 'song/the-staple-singers-ill-take-you-there': 1972, 'song/katrina-and-the-waves-walking-on-sunshine': 1983,
  'song/til-tuesday-voices-carry': 1985, 'song/stray-cats-rock-this-town': 1981, 'song/nena-99-luftballons': 1983, 'song/air-supply-all-out-of-love': 1980,
  'song/after-the-fire-der-kommissar': 1982, 'song/the-buggles-video-killed-the-radio-star': 1979, 'song/the-gap-band-you-dropped-a-bomb-on-me': 1982,
  'song/the-fixx-one-thing-leads-to-another': 1983, 'song/bryan-adams-heaven': 1984, 'song/bryan-adams-summer-of-69': 1985, 'song/bryan-adams-cuts-like-a-knife': 1983,
  'song/ashanti-rock-wit-u-awww-baby': 2003, 'song/jimmy-cliff-the-harder-they-come': 1972, 'song/elliott-smith-miss-misery': 1997,
  'song/sufjan-stevens-mystery-of-love': 2017, 'song/underworld-born-slippy-nuxx': 1996, 'song/orchestral-manoeuvres-in-the-dark-if-you-leave': 1986,
  'song/the-psychedelic-furs-pretty-in-pink': 1981, 'song/silk-city-dua-lipa-electricity': 2018, 'song/teddy-swims-lose-control': 2023, 'song/the-cure-burn': 1994, 'song/cardi-b-wap': 2020, 'song/fleetwood-mac-dreams': 1977,
};
// An alternate take, a song by someone else under a similar name, and a remix of a song that is already in.
const DROP = ['song/george-harrison-give-me-love-give-me-peace-on-earth-take-18', 'song/teddy-wilson-love-grows-on-the-white-oak-tree', 'song/zara-larsson-pinkpantheress-midnight-sun-girls-trip'];
// Apple uses dozens of genre names, some translated. Anything not listed here only shows up under its artist or playlist.
const GENRES = Object.entries({
  'K-Pop': /k-pop/i, 'Hip-Hop': /hip-hop|rap/i, 'R&B': /r&b|soul|funk|disco/i, Alternative: /alternative|オルタナティブ|indie|britpop|punk|new wave/i,
  Dance: /dance|electronic|house|techno/i, Country: /country|americana/i, Latin: /latin|urbano|m[uú]sica|reggaeton/i, Rock: /rock|metal/i, Pop: /pop|singer|adult/i,
});
const genreOf = t => GENRES.find(([, test]) => test.test(t.primaryGenreName))?.[0];

// Other versions of songs already on the list, plus skits and instrumental intros.
const SKIP = /\bskit\b|japanese ver|^(intro|outro)\.|^introduction : youth|^intro : (ringwanderung|calling)|osaka sun mix|\(elodie\)|be our guest|feelslikeimfallinginlive|^👋/i;
const SHORT = 90_000;
// Titles that can't be typed, with the names they are known by.
const NAMES = { '♡': 'Human Heart', '∞': 'Infinity Sign', '🌈': 'Alien Hits / Alien Radio', 'بنی آدم': 'Bani Adam' };
// Bracketed notes that aren't part of the title.
const NOTE = /\s*[([](?:(?:with|from) [^()[\]]*|[^()[\]]*(?:taylor.s version|from the vault|feat\.|music from|featured in|demo\b|bonus track|hidden track|version|remix|\bmix\b|edition|stripped|acoustic|piano|\blive\b|remaster|radio edit|itunes session|play it forward|starfield|fifty shades|laxed|\bmono\b|\bedit\b|director.s cut|theme from|colors show)[^()[\]]*)[)\]]/gi;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function lookup(query) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(`https://itunes.apple.com/lookup?${query}`).catch(() => null);
    if (res?.ok) return (await res.json()).results.filter(r => r.kind === 'song');
    if (tries === 5) throw new Error(`iTunes answered ${res?.status} for ${query}`);
    await sleep(6000);
  }
}

const key = s => s.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const slug = s => s.normalize('NFD').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clean = s => NAMES[s.trim()] ?? s.replace(NOTE, '').replace(/ : /g, ': ').replace(/’/g, "'").trim();

const songs = [];
for (const artist of ARTISTS) {
  const first = artist.id === 'twenty-one-pilots';
  const seen = new Set();
  const add = (track, album, country) => {
    // The first band shipped with plain ids and simpler titles. Keep both, so saved history still matches.
    const name = first ? track.trackName.replace(/\s*\(.*\)$/, '') : clean(track.trackName);
    const same = key(name).replace(/^(intro|outro|interlude|epilogue)(?=.{3})/, '');
    if (!same || seen.has(same)) return;
    seen.add(same);
    songs.push({
      id: first ? slug(name) : `${artist.id}/${slug(name)}`, artist: artist.id, name, album, year: track.releaseDate.slice(0, 4),
      track: track.trackId, genre: genreOf(track), url: track.previewUrl,
      ...(country && { country }), art: track.artworkUrl100.replace('100x100', '400x400'),
    });
  };

  for (const [album, id] of artist.albums) {
    const tracks = await lookup(`id=${id}&entity=song&limit=200`);
    if (!tracks.length) throw new Error(`${artist.name}: ${album} came back empty`);
    for (const t of tracks) if (t.previewUrl && (first || (t.trackTimeMillis >= SHORT && !SKIP.test(t.trackName)))) add(t, album);
  }
  for (const [country, ids] of Object.entries({ us: artist.singles, ...artist.abroad })) {
    const tracks = new Map((await lookup(`id=${ids.join(',')}&country=${country}`)).map(t => [t.trackId, t]));
    for (const id of ids) {
      if (!tracks.get(id)?.previewUrl) throw new Error(`${artist.name}: track ${id} has no preview in the ${country} store`);
      add(tracks.get(id), NON_ALBUM, country === 'us' ? undefined : country);
    }
  }
  console.log(artist.name, songs.filter(s => s.artist === artist.id).length);
}

const ALTERED = /\blive\b|surrender|rework|remix|\bmix\b|karaoke|instrumental|medley|\btake\b|demo|version|session|rehearsal|reprise|speech|interview|commentary|apospasma|^intro\b|^outro\b|ζωντανά|οργανικό|ορχηστρικό/i;
const latin = s => /[^\x00-\x7f]/.test(s) ? greekSound(s).replace(/U/g, 'ou').replace(/T/g, 'th') : s;
// Notes in brackets go, and so does what follows a dash, such as "Remastered 2009".
const plainTitle = t => clean(t.trackName).replace(/\s*[([](?:.*(?:live|με τ|feat|mix|remaster|mono|stereo|take|version|surrender|rework).*)[)\]]/gi, '').replace(/ \(RED\) Edit Version$/, '').replace(/\s+-\s+(?:.*(?:live|remaster|mix|version|mono|single|edit).*)$/i, '').trim();
// Published before these artists had their own list, so the ids stay as they were.
const KEPT = {
  'u2/pride-in-the-name-of-love': 'alternative-rock/u2-pride-in-the-name-of-love',
  'snow-patrol/chasing-cars': 'alternative-rock/snow-patrol-chasing-cars',
  'snow-patrol/all': 'alternative-rock/snow-patrol-all',
  'nikos-oikonomopoulos/gia-kapio-logo': 'greek/nikos-oikonomopoulos-gia-kapio-logo',
  'despina-vandi/sta-dosa-ola': 'greek/despina-vandi-sta-dosa-ola',
  'michalis-hatzigiannis/den-echo-chrono': 'greek/michalis-hatzigiannis-den-echo-chrono',
  'michalis-hatzigiannis/ola-i-tipota': 'greek/michalis-hatzigiannis-ola-i-tipota',
  'michalis-hatzigiannis/to-party': 'greek/michalis-hatzigiannis-party-unplugged',
  'michalis-hatzigiannis/monos-mou': 'greek/michalis-hatzigiannis-monos-mou',
  'michalis-hatzigiannis/na-eisai-ekei': 'greek/michalis-hatzigiannis-eleana-vrachali-na-eisai-ekei',
};
const recordings = [];
for (const { id: artist, name: performer, from, greek, cover, known, since = 0 } of STORE) {
  const country = greek ? 'gr' : 'us', byKey = new Map();
  const found = (await lookup(`id=${from}&entity=song&limit=200&country=${country}`)).filter(t => t.previewUrl && t.releaseDate && t.trackTimeMillis >= SHORT);
  for (const t of found) {
    let title = plainTitle(t);
    if (known && /^[^a-zα-ω]{5,}$/.test(title)) title = title.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, c => c.toUpperCase());
    const year = t.releaseDate.slice(0, 4);
    const sound = greek ? greekSound(title).replace(/\bden\b/g, 'de').replace(/ /g, '') : key(title);
    if (!sound || /karaoke|medley|instrumental|apospasma|sped up|a ?cappella|\[poem\]/i.test(t.trackName)) continue;
    const entry = byKey.get(sound), plain = !ALTERED.test(`${t.trackName} ${t.collectionName}`);
    if (!entry) byKey.set(sound, { t, title, plain, year, ids: [t.trackId] });
    else {
      entry.ids.push(t.trackId);
      if (known && year >= since && (year < entry.year || entry.year < since)) entry.year = year;
      if (plain && !entry.plain) Object.assign(entry, { t, plain });
      if (/[α-ω]/i.test(title) && !/[α-ω]/i.test(entry.title)) entry.title = title;
    }
  }
  // A duet is in the lists of both singers. It is kept once, under the first of them.
  const own = [...byKey].filter(([sound, { t, ids }]) => (!known || ids.some(id => known.includes(id))) && !recordings.some(o => o.track === t.trackId || (o.sound === sound && Math.abs(o.length - t.trackTimeMillis) < 1500)));
  for (const [sound, { t }] of own) recordings.push({ sound, track: t.trackId, length: t.trackTimeMillis });
  own.forEach(([, { t, title, year }], i) => songs.push({
    id: KEPT[`${artist}/${slug(latin(title))}`] ?? `${artist}/${slug(latin(title))}`, artist, name: title, album: clean(t.collectionName).replace(/ - (Single|EP)$/, ''), year: known ? year : t.releaseDate.slice(0, 4),
    track: t.trackId, genre: greek ? undefined : genreOf(t), url: t.previewUrl, ...(greek && { country, greek, ...((known || i < POPULAR_GREEK) && { popular: 1 }) }), art: t.artworkUrl100.replace('100x100', '400x400'),
  }));
  ARTISTS.push({ id: artist, name: performer, greek, cover, written: greek && found.filter(t => t.artistId === from).map(t => t.artistName).sort((a, b) => a.length - b.length)[0] });
  console.log(performer, songs.filter(s => s.artist === artist).length);
}

async function playlistIds(url) {
  const page = await (await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15' } })).text();
  const data = JSON.parse(page.match(/id="serialized-server-data">(.*?)<\/script>/s)?.[1] ?? 'null');
  const found = [];
  (function walk(value) {
    if (!value || typeof value !== 'object') return;
    if (value.artistName && value.contentDescriptor?.kind === 'song') found.push(+value.contentDescriptor.identifiers.storeAdamID);
    Object.values(value).forEach(walk);
  })(data);
  const ids = [...new Set(found)], expected = +page.match(/"trackCount":(\d+)/)?.[1];
  if (!ids.length) throw new Error(`Nothing found at ${url}`);
  if (ids.length !== expected) console.log(`  read ${ids.length} of ${expected}: ${url}`);
  return ids;
}

async function tracksOf(urls) {
  const ids = [], found = new Map();
  for (const url of [urls].flat()) ids.push(...await playlistIds(url));
  for (const country of ['us', 'cy', 'gb']) {
    const missing = ids.filter(id => !found.has(id));
    for (let i = 0; i < missing.length; i += 100)
      for (const t of await lookup(`id=${missing.slice(i, i + 100).join(',')}&country=${country}`)) if (t.previewUrl && t.releaseDate) found.set(t.trackId, { t, country });
  }
  return [...new Set(ids)].filter(id => found.has(id)).map(id => found.get(id));
}

const nameOf = song => song.by ?? ARTISTS.find(a => a.id === song.artist).name;
const people = s => s.toLowerCase().split(/\s*(?:,|&| feat\.? | x | with | and )\s*/).filter(Boolean);
const sameSong = (song, t) => song.track === t.trackId
  || (key(song.name) === key(clean(t.trackName)) && people(nameOf(song)).some(p => people(t.artistName).includes(p)));

// The Greek playlists: public Apple Music playlists by address, or well-known songs by track id.
const GREEK_LISTS = JSON.parse(readFileSync(new URL('greek-playlists.json', import.meta.url), 'utf8'));
const lists = [];
for (const { id: list, name, url, tracks = [] } of GREEK_LISTS) {
  const ids = [], found = url ? (await tracksOf(url)).map(({ t }) => t) : [];
  for (let i = 0; i < tracks.length; i += 100) found.push(...(await lookup(`id=${tracks.slice(i, i + 100).join(',')}&country=gr`)).filter(t => t.previewUrl));
  for (const t of found) {
    const title = plainTitle(t), sound = greekSound(title).replace(/ /g, '');
    let song = songs.find(s => s.greek && (s.track === t.trackId || (greekSound(s.name).replace(/ /g, '') === sound && greekSound(t.artistName).split(' ').some(w => w.length > 2 && greekSound(nameOf(s)).includes(w)))));
    if (!song) songs.push(song = {
      id: `greek/${slug(latin(t.artistName))}-${slug(latin(title))}`, by: t.artistName, name: title, album: clean(t.collectionName).replace(/ - (Single|EP)$/, ''), year: t.releaseDate.slice(0, 4),
      track: t.trackId, url: t.previewUrl, country: 'gr', greek: 1, art: t.artworkUrl100.replace('100x100', '400x400'),
    });
    if (!ids.includes(song.id)) ids.push(song.id);
  }
  lists.push({ id: list, name, greek: 1, ids });
  console.log(name, ids.length);
}
for (const list of PLAYLISTS) {
  const ids = [];
  for (const { t, country } of await tracksOf(list.url)) {
    let song = songs.find(s => sameSong(s, t));
    if (!song) {
      const name = clean(t.trackName), id = `${list.id === 'alternative-rock' ? list.id : 'song'}/${slug(t.artistName)}-${slug(name)}`;
      if (DROP.includes(id)) continue;
      const year = YEARS[id] ?? +t.releaseDate.slice(0, 4);
      if (year < list.from || year > list.to) console.log(`  check the year: ${id}, ${year}`);
      song = {
        id, by: t.artistName, name, album: t.collectionName.replace(/ - (Single|EP)$/, ''), year: String(year),
        track: t.trackId, genre: genreOf(t), url: t.previewUrl, ...(country !== 'us' && { country }), art: t.artworkUrl100.replace('100x100', '400x400'),
      };
      songs.push(song);
    }
    if (!ids.includes(song.id)) ids.push(song.id);
  }
  lists.push({ id: list.id, name: list.name, hidden: list.hidden, ids });
  console.log(list.id, ids.length);
}

for (const [artist, url] of Object.entries(POPULAR)) {
  const own = songs.filter(s => s.artist === artist);
  for (const { t } of await tracksOf(url)) {
    const song = own.find(s => sameSong(s, t));
    if (song) song.popular = 1; else console.log(`  not in our list: ${t.artistName}, ${t.trackName}`);
  }
  console.log(artist, 'popular', own.filter(s => s.popular).length);
}

const shared = songs.filter((s, i) => songs.findIndex(o => o.id === s.id) !== i);
if (shared.length) throw new Error(`Two songs share an id: ${shared.map(s => `${s.id} (${s.name} / ${songs.find(o => o.id === s.id).name})`).join(', ')}`);
const artists = ARTISTS.map(({ id, name, cover, greek, written }) => ({ id, name, greek, written: written || undefined, cover: (songs.find(s => s.artist === id && cover && s.album.startsWith(cover)) ?? songs.find(s => s.artist === id)).art }));
// The two addresses every preview and cover starts with are cut here and put back in game.js.
const lines = songs.map(s => JSON.stringify({ ...s, url: s.url.replace('https://audio-ssl.itunes.apple.com/itunes-assets/', '~'), art: s.art.replace('https://is1-ssl.mzstatic.com/image/thumb/', '~') }));
writeFileSync(new URL('songs.js', import.meta.url),
  `// Generated by update-songs.mjs\nconst ARTISTS = ${JSON.stringify(artists)};\nconst PLAYLISTS = ${JSON.stringify(lists)};\nconst SONGS = [\n${lines.join(',\n')}\n];\n`);
console.log(`${songs.length} songs written`);
