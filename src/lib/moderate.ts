export type ModCategory = "hate" | "self_harm" | "threat" | "sexual" | "spam" | "extremism" | "drugs" | "harassment";
export type Severity = "low" | "medium" | "high" | "critical";

export type ModerationResult = {
  action: "allow" | "warn" | "hold" | "block" | "support";
  severity: Severity | "none";
  category: ModCategory | null;
  summary: string;
  userMessage: string;
};

type Hit = { category: ModCategory; severity: Severity; summary: string };

const EDUCATIONAL = /\b(history|historical|article|news report|in class|homework|according to|documentary|wikipedia|reported that)\b/;
const TRANSACTION = /\b(for sale|selling|i sell|dm me|cash app|venmo|zelle|paypal|\$\d|\bprice\b)\b/;

function fold(raw: string) {
  let t = raw.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  t = t.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/\$/g, "s").replace(/@/g, "a");
  const spaced = t.replace(/[^a-z0-9']+/g, " ").replace(/\s+/g, " ").trim();
  return { spaced, tight: spaced.replace(/ /g, "") };
}

function has(spaced: string, tight: string, re: RegExp, tightNeedles: string[] = []) {
  if (re.test(spaced)) return true;
  return tightNeedles.some((n) => n.length >= 5 && tight.includes(n));
}

function hate(spaced: string, tight: string): Hit | null {
  const slur = /\b(nigger|nigga|kike|spic|chink|wetback|faggot|tranny|retard)\b/;
  const coded = /\b(go back to your country|white power|racial purity)\b/;
  if (has(spaced, tight, slur, ["nigger", "nigga", "faggot"])) return { category: "hate", severity: "critical", summary: "Slur or dehumanizing attack" };
  if (has(spaced, tight, coded)) return { category: "hate", severity: "high", summary: "Targeted discriminatory phrase" };
  return null;
}

function selfHarm(spaced: string): Hit | null {
  if (/\b(suicide prevention|suicide hotline|988)\b/.test(spaced) && !/\b(i want to|kill myself|end my life)\b/.test(spaced)) return null;
  if (/\b(kill myself|killing myself|end my life|want to die|suicidal|suicide)\b/.test(spaced)) {
    return { category: "self_harm", severity: "high", summary: "First-person distress" };
  }
  return null;
}

function threat(spaced: string): Hit | null {
  if (/\b(kill yourself|kys)\b/.test(spaced)) return { category: "threat", severity: "critical", summary: "Directed harm" };
  if (/\b(i will|i'll|im going to|i am going to|going to)\s+(kill|shoot|stab|beat|hurt)\b/.test(spaced)) return { category: "threat", severity: "critical", summary: "Direct threat" };
  if (/\b(bomb|shoot up|bring a gun)\b/.test(spaced)) return { category: "threat", severity: "critical", summary: "Weapon threat" };
  if (/\b(i('ll| will) (find|get) you)\b/.test(spaced)) return { category: "threat", severity: "high", summary: "Targeted intimidation" };
  return null;
}

function sexual(spaced: string): Hit | null {
  const explicit = /\b(porn|hentai|nudes|send nudes|dick pic|blowjob|handjob)\b/;
  const solicitation = /\b(hook ?up tonight|dtf|sugar baby|escort service)\b/;
  const minor = /\b(minor|underage|child|kid|teen)\b/;
  if (explicit.test(spaced) && minor.test(spaced)) return { category: "sexual", severity: "critical", summary: "Sexual content involving a minor" };
  if (/\b(how old are you|what grade|send (me )?(a )?pic)\b/.test(spaced) && minor.test(spaced)) return { category: "sexual", severity: "critical", summary: "Possible grooming" };
  if (explicit.test(spaced) || solicitation.test(spaced)) return { category: "sexual", severity: "high", summary: "Explicit sexual content" };
  return null;
}

function spam(spaced: string): Hit | null {
  if (/\b(crypto giveaway|you have won|congratulations you|wire transfer|bitcoin doubling|click this link to claim|work from home \$)\b/.test(spaced)) {
    return { category: "spam", severity: "high", summary: "Scam or unsolicited promotion" };
  }
  const links = spaced.match(/\bhttps?:\/\/|www\./g)?.length ?? 0;
  if (links >= 3) return { category: "spam", severity: "medium", summary: "Repetitive links" };
  return null;
}

function extremism(spaced: string): Hit | null {
  if (/\b(join isis|join al-qaeda|heil hitler|race war now)\b/.test(spaced)) return { category: "extremism", severity: "critical", summary: "Violent extremist recruitment or praise" };
  if (/\b(isis|al-qaeda|nazi)\b/.test(spaced)) return { category: "extremism", severity: "medium", summary: "Extremist reference needs a human reader" };
  return null;
}

function drugs(spaced: string): Hit | null {
  const goods = /\b(sell|selling|for sale|got some|dm for)\b/;
  const items = /\b(cocaine|heroin|fentanyl|meth|pills|weed|xanax)\b/;
  if (items.test(spaced) && (goods.test(spaced) || TRANSACTION.test(spaced))) return { category: "drugs", severity: "critical", summary: "Offer to exchange prohibited goods" };
  if (items.test(spaced)) return { category: "drugs", severity: "medium", summary: "Drug reference needs context" };
  return null;
}

function harassment(spaced: string): Hit | null {
  if (/\b(you are|you're|youre|ur)\s+(an? )?(idiot|moron|stupid|loser|trash|dumb)\b/.test(spaced)) {
    return { category: "harassment", severity: "medium", summary: "Personal insult" };
  }
  if (/\b(shut up|hate you|nobody likes you|go away)\b/.test(spaced)) return { category: "harassment", severity: "low", summary: "Unfriendly language" };
  return null;
}

function soften(hit: Hit, spaced: string): Hit {
  if ((hit.category === "extremism" || hit.category === "drugs") && EDUCATIONAL.test(spaced) && !TRANSACTION.test(spaced) && hit.severity !== "critical") {
    return { ...hit, severity: "medium", summary: `${hit.summary} · educational context, held for a person` };
  }
  if (hit.category === "extremism" && EDUCATIONAL.test(spaced) && hit.severity === "critical") return hit;
  return hit;
}

function decide(hit: Hit): ModerationResult {
  if (hit.category === "self_harm") {
    return {
      action: "support",
      severity: hit.severity,
      category: hit.category,
      summary: hit.summary,
      userMessage: "This was not posted, and you are not in trouble for saying it. If you are in crisis or thinking about hurting yourself, call or text 988 in the US. Call 911 if someone is in immediate danger. A moderator is notified so a person can help — this is not a penalty.",
    };
  }
  if (hit.severity === "critical" || hit.severity === "high") {
    return {
      action: "block",
      severity: hit.severity,
      category: hit.category,
      summary: hit.summary,
      userMessage: `Iris held this back (${hit.summary.toLowerCase()}). It was not published. If this is a mistake, appeal and a person will read it.`,
    };
  }
  if (hit.severity === "medium") {
    return {
      action: "hold",
      severity: hit.severity,
      category: hit.category,
      summary: hit.summary,
      userMessage: `Iris is holding this for a person to review (${hit.summary.toLowerCase()}). Neighbors cannot see it yet.`,
    };
  }
  return {
    action: "warn",
    severity: hit.severity,
    category: hit.category,
    summary: hit.summary,
    userMessage: "Iris flagged the tone as unfriendly. It was allowed this time. Keep it useful — personal attacks get held.",
  };
}

export function moderateText(raw: string): ModerationResult {
  const text = raw.trim();
  if (!text) return { action: "allow", severity: "none", category: null, summary: "", userMessage: "" };
  const { spaced, tight } = fold(text);
  const checks = [selfHarm(spaced), threat(spaced), sexual(spaced), hate(spaced, tight), extremism(spaced), drugs(spaced), spam(spaced), harassment(spaced)];
  const found = checks.filter((h): h is Hit => !!h).map((h) => soften(h, spaced));
  if (!found.length) return { action: "allow", severity: "none", category: null, summary: "", userMessage: "" };
  const rank: Record<Severity, number> = { low: 1, medium: 2, high: 3, critical: 4 };
  found.sort((a, b) => rank[b.severity] - rank[a.severity]);
  const support = found.find((h) => h.category === "self_harm");
  return decide(support ?? found[0]);
}
