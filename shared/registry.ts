// Owner-authorized headline directory. Country denotes a candidate publication market, never event location.
const leads = [
  [
    "Investigative",
    "Global",
    "world",
    "Bellingcat|bellingcat.com|NL;OCCRP|occrp.org;ProPublica|propublica.org|US;ICIJ|icij.org|US;The Bureau of Investigative Journalism|thebureauinvestigates.com|GB;The Intercept|theintercept.com|US;Drop Site News|dropsitenews.com|US",
  ],
  [
    "Journalism",
    "Global",
    "world",
    "Democracy Now!|democracynow.org|US;Responsible Statecraft|responsiblestatecraft.org|US;The Conversation|theconversation.com;Global Voices|globalvoices.org;The New Humanitarian|thenewhumanitarian.org|CH;Inter Press Service|ipsnews.net;BBC News|bbc.com|GB",
  ],
  [
    "Wire",
    "Global",
    "world",
    "Reuters|reuters.com;Associated Press|apnews.com|US",
  ],
  [
    "Journalism",
    "Middle East",
    "palestine",
    "+972 Magazine|972mag.com;Middle East Eye|middleeasteye.net|GB;Al Jazeera English|aljazeera.com|QA;The Electronic Intifada|electronicintifada.net;Mondoweiss|mondoweiss.net|US;Palestine Chronicle|palestinechronicle.com;Haaretz|haaretz.com|IL;The Times of Israel|timesofisrael.com|IL;The New Arab|newarab.com;Al-Monitor|al-monitor.com",
  ],
  ["Government agency", "Middle East", "palestine", "WAFA|wafa.ps|PS"],
  [
    "Humanitarian",
    "Global",
    "world",
    "UN OCHA|unocha.org;UNRWA|unrwa.org;ICRC|icrc.org",
  ],
  ["Institution", "Global", "health", "WHO|who.int"],
  [
    "Judicial",
    "Global",
    "world",
    "International Court of Justice|icj-cij.org|NL;International Criminal Court|icc-cpi.int|NL",
  ],
  [
    "Advocacy",
    "Global",
    "world",
    "Human Rights Watch|hrw.org;Amnesty International|amnesty.org;B'Tselem|btselem.org|IL;Al-Haq|alhaq.org|PS",
  ],
  [
    "Journalism",
    "North America",
    "canada",
    "The Narwhal|thenarwhal.ca|CA;The Tyee|thetyee.ca|CA;The Breach|breachmedia.ca|CA;Canada's National Observer|nationalobserver.com|CA;CBC|cbc.ca|CA",
  ],
  [
    "Journalism",
    "Asia",
    "world",
    "Dawn|dawn.com|PK;The Friday Times|thefridaytimes.com|PK;Business Recorder|brecorder.com|PK;Scroll.in|scroll.in|IN;The Wire|thewire.in|IN;Newslaundry|newslaundry.com|IN;The Hindu|thehindu.com|IN;Article 14|article-14.com|IN;The Daily Star|thedailystar.net|BD;Dhaka Tribune|dhakatribune.com|BD;Amu TV|amu.tv|AF;Hasht-e Subh|8am.media|AF;Rappler|rappler.com|PH;Malaysiakini|malaysiakini.com|MY;The Diplomat|thediplomat.com",
  ],
  [
    "Journalism",
    "Africa",
    "world",
    "Daily Maverick|dailymaverick.co.za|ZA;Premium Times|premiumtimesng.com|NG;Africa Is a Country|africasacountry.com",
  ],
  [
    "Investigative",
    "Latin America",
    "world",
    "Agência Pública|apublica.org|BR;El Faro|elfaro.net|SV;InSight Crime|insightcrime.org",
  ],
  [
    "Journalism",
    "Europe",
    "world",
    "openDemocracy|opendemocracy.net|GB;EUobserver|euobserver.com|BE;Mediapart|mediapart.fr|FR;The Guardian|theguardian.com|GB",
  ],
  [
    "Journalism",
    "Oceania",
    "world",
    "The Saturday Paper|thesaturdaypaper.com.au|AU;Crikey|crikey.com.au|AU;ABC Australia|abc.net.au|AU;SBS|sbs.com.au|AU",
  ],
  [
    "Constructive",
    "Global",
    "solutions",
    "Positive News|positive.news|GB;Good News Network|goodnewsnetwork.org|US;Reasons to be Cheerful|reasonstobecheerful.world;The Optimist Daily|optimistdaily.com;Good Good Good|goodgoodgood.co;Fix The News|fixthenews.com;YES! Media|yesmagazine.org;The Better India|thebetterindia.com|IN",
  ],
  [
    "Journalism",
    "Global",
    "science",
    "Nature|nature.com;Science News|sciencenews.org|US",
  ],
  [
    "Journalism",
    "Global",
    "technology",
    "Ars Technica|arstechnica.com|US;MIT Technology Review|technologyreview.com|US",
  ],
  ["Journalism", "Global", "business", "Financial Times|ft.com|GB"],
  ["Journalism", "Global", "health", "STAT|statnews.com|US"],
  [
    "Journalism",
    "Global",
    "environment",
    "Mongabay|mongabay.com;Grist|grist.org|US",
  ],
];
export const registry = leads.flatMap(([kind, region, topic, row]) =>
  row.split(";").map((entry) => {
    const [name, domain, country] = entry.split("|");
    return {
      name,
      website: "https://" + domain,
      country: country || null,
      region,
      topics: [topic],
      kind,
      language: null,
      ownership: null,
      feed: null,
      identity: "unverified",
      verification: "unchecked",
      permission: "owner-confirmed headline links",
      enabled: true,
      lastSuccess: null,
      restrictions: "Headlines, links and publisher-supplied preview images. No full articles.",
    };
  }),
);
