import type { Article } from "../../shared/news";

// Prefer a shorter edition to filling it with neutral or mixed news.
// A publisher's editorial focus alone says little about one headline.
const distress = [
  /\b(?:wars?|warfare|attacks?|strikes?|bomb\w*|violence|violent|shoot\w*|murders?|kill\w*|massacre|hostages?|weapons?|military|terror\w*|abuse|assault\w*|crime|arrests?)\b/,
  /\b(?:dead\w*|deaths?|dies?|died|dying|fatal\w*|injur\w*|missing|traged\w*|tragic|grief|mourning|loss|victims?|bodies|survivors?|trauma\w*|heartbreak\w*)\b/,
  /\b(?:crash\w*|flood\w*|wildfires?|earthquake\w*|disasters?|catastroph\w*|famine|crisis|outbreak\w*|shattered|fraud|scams?|setbacks?|threat\w*|fear\w*|warning\w*|layoffs?)\b/,
  /\b(?:no|not|never|without|fails?|failed|failure|denied|refuses?|despite|but|amid|could|might|may|hopes? to|plans? to|promises? to)\b|n't\b|\?/,
];
const uplifting = [
  /\b(?:acts? of kindness|heartwarming|happy ending|reunited|reunites|reunion|finds? (?:a |their )?forever home|adopted|rescued|returns? home safely)\b/,
  /\b(?:volunteers? (?:help|deliver|build|plant)|raises? [£$€]\d|donates?|donated|gives? back|free meals|grants? wishes|dream comes true|wins? (?:a )?scholarship)\b/,
  /\b(?:saved from extinction|record recovery|makes? a comeback|back from the brink|released (?:back )?into the wild|newborn (?:cub|calf|panda)|welcomes? (?:a )?(?:baby|newborn))\b/,
  /\b(?:habitats?|reefs?|forests?|wetlands?|wildlife|nature|rivers?|ecosystems?)\b.*\b(?:restored|recovers?|recovered|rebounds?|thrives?|flourishes|returns?)\b/,
  /\b(?:restores?|restored|replants?)\b.*\b(?:habitats?|reefs?|forests?|wetlands?|rivers?|ecosystems?|sight|hearing)\b/,
  /\b(?:eradicated|successful treatment|in remission|regains? (?:sight|hearing)|walks? again|clean energy milestone|expanded access to (?:education|healthcare|clean water)|reduced poverty)\b/,
  /\b(?:breakthrough|milestone)\b.*\b(?:helps?|powers?|heals?|saves? lives|restores?)\b/,
];

export function isHappyNews({ title }: Article): boolean {
  const text = title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, " ");
  return (
    !distress.some((rule) => rule.test(text)) &&
    uplifting.some((rule) => rule.test(text))
  );
}
