import type { Article } from "../../shared/news";

// Apply the same hard exclusions even at constructive outlets. Some of their
// reporting is important but too distressing for a feel-good edition.
const exclude = [
  /\b(?:wars?|warfare|attacks?|strikes?|bomb\w*|violence|violent|shoot\w*|murders?|kill\w*|massacre|hostages?|weapons?|military|terror\w*|abuse|assault\w*|crime|arrests?|prison|guilty|missiles?|genocide)\b/,
  /\b(?:dead|deadly|deaths?|dies?|died|dying|fatal\w*|injur\w*|missing|traged\w*|tragic|grief|mourning|loss|victims?|bodies|survivors?|trauma\w*|heartbreak\w*|bullying|orphan\w*|funeral|obituary|buried alive|goodbye|jawbone)\b/,
  /\b(?:crash\w*|flood\w*|wildfires?|earthquake\w*|disasters?|catastroph\w*|famine|crisis|conflict|disputes?|shooting|corruption|ransom|extremism|homelessness|cuts to|slashes|poverty worsens|scandal|accused|charged|critici\w*|backlash|rallies|abandoned|hunger|malnutrition|brutal|abduction|struggles?|sues|sued|fined|banned|ban|closes?|closing|closed|clashes?|opposes?|defeat|outbreak\w*|shattered|fraud|scams?|setbacks?|threat\w*|fear\w*|warning\w*|layoffs?|hurricane\w*|devastat\w*|mortality|eviction\w*|drown\w*|emergency|suffering|trapped|sinking|painful|danger\w*)\b/,
  /\b(?:no|not|never|fails?|failed|failure|denied|refuses?|despite|but|amid|could|might|may|hopes? to|plans? to|promises? to)\b|n't\b|\?/,
  /\b(?:campaign|election\w*|president\w*|minister\w*|politic\w*|senator\w*|parliament\w*|trump|netanyahu|government|congress|candidate\w*|voters?|sanctions?|court|lawsuit|tariffs?|investigat\w*|idf|troops?|runs? for office|shortages?|hiring|fired|critics?|weeks to live|months to live|protests?|stocks?|shareholders?|betting|jackpot)\b/,
  /\b(?:podcast|transcript|horoscope|astrology|good news in history|sponsored|gift guide|coupon|promo code|lottery|black friday|shopping|discount|opinion|rumou?rs?)\b/,
];
const clearWin = [
  /\b(?:emissions|plastic waste|pollution|poverty) (?:have |has )?(?:fallen|dropped|declined|plummeted|hit (?:a )?record low)\b/,
  /\b(?:recycl\w*|raises?|raised|raising)\b.*\b(?:for charity|for a good cause|for children|for schools|for families)\b/,
  /\b(?:wins?|won|receives?)\b.*\b(?:medal of honor|humanitarian award|bravery award|peace prize)\b/,
  /\b(?:acts? of kindness|heartwarming|happy ending|reunited|reunites|reunion|reuniting|finds? (?:a |their )?forever home|returns? home safely|pay it forward|pays it forward|random kindness|kindness test|makes? (?:a |their )?dreams? come true|dream comes true)\b/,
  /\b(?:volunteers? (?:help|deliver|build|plant)|gives? back|free meals|grants? wishes|wins? (?:a )?scholarship|saved from extinction|released (?:back )?into the wild|newborn (?:cub|calf|panda)|welcomes? (?:a )?(?:baby|newborn))\b/,
  /\b(?:successful treatment|in remission|regains? (?:sight|hearing)|walks? again|clean energy milestone|expanded access to (?:education|healthcare|clean water)|reduced poverty|lifesaving transplants?|saves? lives|saved (?:[\d.,]+ (?:million )?)?lives|cancer[ -]free)\b/,
  /\b(?:breakthrough|milestone)\b.*\b(?:helps?|powers?|heals?|saves? lives|restores?)\b/,
];
// Require both a beneficiary and a positive development, in either order.
const outcomes: [RegExp, RegExp][] = [
  [
    /\b(?:school\w*|families|children|kids|students?|community|communities|libraries|library|charit\w*|shelters?|food banks?|hospital\w*|nonprofit\w*|patients?|neighbors?|neighbours?|villages?|wheelchair|homeless|seniors?|refugees?|orphans?)\b/,
    /\b(?:donat\w*|gifted|fundrais\w*|rais(?:ed|es|ing) [£$€₹]?\d|builds? (?:homes?|schools?|gardens?|libraries)|built (?:homes?|schools?|gardens?|libraries)|free (?:care|books?|food|education|housing|rides?|medical)|helps? (?:families|children|kids|students|communities|fund|build)|helped (?:families|children|students)|volunteer(?:s|ed)? (?:at a shelter|with a charity|to help)|came together|brings? together|brought .* together|gives? away|surprises?|scholarships?|grants?|pays? for|pool money|finally reach)\b/,
  ],
  [
    /\b(?:pupp\w*|kittens?|pets?|dogs?|cats?|animals?|birds?|turtles?|penguins?|pandas?|koalas?|elephants?|whales?|dolphins?|seals?|wildlife|kangaroo\w*|horses?|bears?|cubs?|plants?|orchids?)\b/,
    /\b(?:rescued|adopted|adoptions?|fostered|freed|safe again|new start|new home|first steps|born|hatch\w*|rehabilitated|saved|back home|returns? to the wild)\b/,
  ],
  [
    /\b(?:habitats?|reefs?|forests?|wildlife|nature|rivers?|ecosystems?|wetlands?|species|trees?|salmon|fish|birds?|whales?|oysters?|native plants?|coral|rainforest\w*|canopy|conservation|biodiversity|parks?|wildlife crossing|populations?)\b/,
    /\b(?:restor\w*|recovers?|recovered|rebounds?|thrives?|thriving|flourishes|returns?|protect(?:ed|s)?|preserv\w*|replant\w*|plant(?:ed|s|ing)?|reintroduc\w*|saves?|saved|comeback|back from the brink|increased|doubled|rediscover\w*|opens?|reconnect\w*|recovery|sanctuary)\b/,
  ],
  [
    /\b(?:solar|renewable\w*|clean energy|clean water|safe water|recycling|electric vehicles?|wind power)\b/,
    /\b(?:powers|powered|panels power|go solar|goes solar|record high|milestone|outselling|overtakes?|reaches?|delivers?|first ever|launches?|gets? access)\b/,
  ],
  [
    /\b(?:sight|hearing|blind|deaf|mobility|vision|healthcare|drinking water|electricity)\b/,
    /\b(?:restores?|restored|regained|for the first time|brings? .* to|access to|life[ -]changing)\b/,
  ],
  [
    /\b(?:artist\w*|filmmaker\w*|film|musician\w*|student\w*|children|teen\w*|athlete\w*|para games|teacher\w*|youngster\w*)\b/,
    /\b(?:wins? (?:a |the )?(?:top |first )?(?:prize|award|gold|medal)|won (?:a |the )?(?:top |first )?(?:prize|award|gold|medal)|made .* proud|breaks? (?:a |the )?world record|standing ovation|graduates?|makes? history)\b/,
  ],
];
// Softer human-interest cues need a second signal from an approved solutions desk.
const humanInterest = [
  /\b(?:festive|celebrat\w*|christmas (?:tradition|lights|greeting|decorations)|festival|love song|huge surprise|inspir\w*|joyful|joy|delights?|adorable|heartfelt|friendships?|potluck|volunteered|creativity|new chapter for young readers)\b/,
  /\b(?:recycl\w*|reusable|recyclable|go(?:ing)? electric|green spaces|permanent preserve|animal welfare|wildlife tourism|rebuilds?|rebuild|livelihood|community garden|growing a community|self.sufficien\w*)\b/,
  /\b(?:discovers? (?:a )?new species|newly.discovered|new species|nurseries|telescope|stars|lifesaving|life.saving|extended survival|success(?:ful)?|award.winning|transplants?|first in .* history|good for your health|rates have fallen|new record|million .* bottles)\b/,
];
export function isHappyNews({ title, kind }: Article) {
  const text = title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, " ");
  if (exclude.some((r) => r.test(text))) return false;
  if (
    clearWin.some((r) => r.test(text)) ||
    outcomes.some(
      ([subject, change]) => subject.test(text) && change.test(text),
    )
  )
    return true;
  return kind === "Constructive" && humanInterest.some((r) => r.test(text));
}
